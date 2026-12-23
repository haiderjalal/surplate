"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { notifyNewListing } from "@/lib/push";
import { SITE, STRIPE_COUNTRY } from "@/lib/config";
import {
  imageFileSchema,
  formToObject,
  listingSchema,
  parseForm,
  pickupCodeSchema,
  restaurantSchema,
} from "@/lib/validation";
import { discountPercent } from "@/lib/money";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function createRestaurantAction(formData: FormData) {
  const parsed = parseForm(restaurantSchema, formToObject(formData));
  if (!parsed.success) redirect("/restaurant/onboarding?error=invalid");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/restaurant/onboarding");

  const slug = `${slugify(parsed.data.name) || "restaurant"}-${randomUUID().slice(0, 6)}`;
  const { error } = await supabase.from("restaurants").insert({
    owner_id: user.id,
    name: parsed.data.name,
    slug,
    cuisine: parsed.data.cuisine || null,
    description: parsed.data.description || null,
    address: parsed.data.address,
    city: parsed.data.city,
  });
  if (error) redirect(`/restaurant/onboarding?error=${error.code === "23505" ? "exists" : "failed"}`);

  revalidatePath("/restaurant");
  redirect("/restaurant?welcome=1");
}

/** Starts Stripe Connect Express onboarding so the restaurant can receive payouts. */
export async function startStripeOnboardingAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/restaurant");

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id, name, owner_id")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!restaurant) redirect("/restaurant/onboarding");

  // stripe_account_id is server-only, so read and write it with the service role after the ownership check above.
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("restaurants")
    .select("stripe_account_id")
    .eq("id", restaurant.id)
    .single();

  const stripe = getStripe();
  let accountId = row?.stripe_account_id ?? null;
  if (!accountId) {
    const account = await stripe.accounts.create(
      {
        type: "express",
        country: STRIPE_COUNTRY,
        email: user.email,
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        business_profile: { name: restaurant.name },
        metadata: { restaurant_id: restaurant.id },
      },
      // Retries (see lib/stripe.ts) must never create a second connected account for the same restaurant.
      { idempotencyKey: `restaurant-account-${restaurant.id}` },
    );
    accountId = account.id;
    await admin.from("restaurants").update({ stripe_account_id: accountId }).eq("id", restaurant.id);
  }

  const link = await stripe.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${SITE.url}/restaurant?stripe=refresh`,
    return_url: `${SITE.url}/restaurant?stripe=returned`,
  });
  redirect(link.url);
}

export async function createListingAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/restaurant");

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id, name, city, status")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!restaurant || restaurant.status !== "approved") redirect("/restaurant?error=not_approved");

  const parsed = listingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    quantity: formData.get("quantity"),
    originalPriceDollars: formData.get("originalPriceDollars"),
    discountPercent: formData.get("discountPercent"),
    orderOpensAt: formData.get("orderOpensAt"),
    orderClosesAt: formData.get("orderClosesAt"),
    pickupStart: formData.get("pickupStart"),
    pickupEnd: formData.get("pickupEnd"),
    dietaryTags: formData.getAll("dietaryTags"),
  });
  if (!parsed.success) redirect("/restaurant/listings/new?error=invalid");

  // Image validation: type and size checked here, and again by the bucket policy.
  const file = formData.get("image");
  let imagePath: string | null = null;
  if (file instanceof File && file.size > 0) {
    const check = imageFileSchema.safeParse({ type: file.type, size: file.size });
    if (!check.success) redirect("/restaurant/listings/new?error=image");
    const ext = EXT[file.type];
    imagePath = `${restaurant.id}/${randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from("listing-images")
      .upload(imagePath, bytes, { contentType: file.type, upsert: false });
    if (uploadError) redirect("/restaurant/listings/new?error=upload");
  }

  const d = parsed.data;
  const original = Math.round(d.originalPriceDollars * 100);
  const sale = Math.round((original * (100 - d.discountPercent)) / 100);

  const { data: created, error } = await supabase
    .from("listings")
    .insert({
      restaurant_id: restaurant.id,
      title: d.title,
      description: d.description || null,
      image_path: imagePath,
      dietary_tags: d.dietaryTags,
      quantity_total: d.quantity,
      quantity_left: d.quantity,
      original_price_cents: original,
      sale_price_cents: sale,
      order_opens_at: d.orderOpensAt,
      order_closes_at: d.orderClosesAt,
      pickup_start: d.pickupStart,
      pickup_end: d.pickupEnd,
    })
    .select("id")
    .single();

  if (error || !created) redirect("/restaurant/listings/new?error=failed");

  // Push fan-out runs after the response is sent, so the restaurant never waits on subscriber delivery.
  // A failed push never blocks publishing and is only logged.
  const alert = {
    listingId: created.id,
    title: d.title,
    restaurantName: restaurant.name,
    city: restaurant.city,
    percentOff: discountPercent(original, sale),
  };
  after(async () => {
    try {
      await notifyNewListing(alert);
    } catch (err) {
      console.error("push fan-out failed", err);
    }
  });

  revalidatePath("/deals");
  revalidatePath("/restaurant");
  redirect("/restaurant?listed=1");
}

export async function cancelListingAction(formData: FormData) {
  const listingId = String(formData.get("listingId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) redirect("/restaurant?error=invalid");

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_listing", { p_listing_id: listingId });
  if (error) redirect("/restaurant?error=cancel");
  revalidatePath("/deals");
  redirect("/restaurant?cancelled=1");
}

export async function completePickupAction(formData: FormData) {
  const restaurantId = String(formData.get("restaurantId") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  const parsed = pickupCodeSchema.safeParse({ restaurantId, code });
  if (!parsed.success) redirect("/restaurant?pickup=invalid");

  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_pickup", {
    p_restaurant_id: parsed.data.restaurantId,
    p_code: parsed.data.code,
  });
  if (error) redirect("/restaurant?pickup=notfound");
  redirect("/restaurant?pickup=ok");
}
