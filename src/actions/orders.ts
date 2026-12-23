"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { CURRENCY, LIMITS, SITE } from "@/lib/config";
import { checkoutSchema, formToObject, parseForm } from "@/lib/validation";

/**
 * 1. reserve_listing() locks stock and computes prices/fees in SQL (customer's own session).
 * 2. Stripe Checkout is created with the order's amounts and an application fee for the platform.
 * 3. The webhook confirms payment. Abandoned sessions release stock automatically.
 */
export async function startCheckoutAction(formData: FormData) {
  const parsed = parseForm(checkoutSchema, formToObject(formData));
  if (!parsed.success) redirect("/deals?error=invalid");
  const { listingId, quantity } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(`/deals/${listingId}`)}`);

  const { data: order, error: reserveError } = await supabase.rpc("reserve_listing", {
    p_listing_id: listingId,
    p_quantity: quantity,
  });
  if (reserveError || !order) {
    const reason = reserveError?.message ?? "unknown";
    const known = ["insufficient_stock", "outside_order_window", "listing_not_live", "restaurant_not_accepting_orders"];
    redirect(`/deals/${listingId}?error=${known.find((k) => reason.includes(k)) ?? "unavailable"}`);
  }

  // Service role: needed to read the restaurant's Stripe account id and store the session id on the order.
  const admin = createAdminClient();
  // One round trip: listing plus its restaurant (service role, needed for the Connect account id).
  const { data: row } = await admin
    .from("listings")
    .select("title, restaurant_id, restaurants(name, stripe_account_id)")
    .eq("id", listingId)
    .single();
  const restaurant = row?.restaurants as unknown as { name: string; stripe_account_id: string | null } | null;
  const listingTitle = row?.title as string;

  if (!restaurant?.stripe_account_id) {
    await admin.rpc("release_order", { p_order_id: order.id, p_status: "cancelled" });
    redirect(`/deals/${listingId}?error=unavailable`);
  }

  const stripe = getStripe();
  const unitAmount = order.unit_price_cents as number;
  const feeAmount = order.customer_fee_cents as number;
  const applicationFee = (order.commission_cents as number) + feeAmount;
  const expiresAt = Math.floor(Date.now() / 1000) + LIMITS.checkoutSessionMinutes * 60 + 60;

  let session;
  try {
    session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: user.email,
        client_reference_id: order.id,
        line_items: [
          {
            quantity: order.quantity,
            price_data: {
              currency: CURRENCY,
              unit_amount: unitAmount,
              product_data: { name: `${listingTitle} · ${restaurant!.name}` },
            },
          },
          ...(feeAmount > 0
            ? [
                {
                  quantity: 1,
                  price_data: {
                    currency: CURRENCY,
                    unit_amount: feeAmount,
                    product_data: { name: "Service fee" },
                  },
                },
              ]
            : []),
        ],
        // Destination charge: restaurant receives subtotal minus commission. Platform keeps commission + service fee.
        payment_intent_data: {
          application_fee_amount: applicationFee,
          transfer_data: { destination: restaurant.stripe_account_id },
          metadata: { order_id: order.id },
        },
        metadata: { order_id: order.id },
        success_url: `${SITE.url}/account?order=${order.id}`,
        cancel_url: `${SITE.url}/deals/${listingId}?cancelled=1`,
        expires_at: expiresAt,
      },
      { idempotencyKey: `checkout-${order.id}` },
    );
  } catch (err) {
    console.error("stripe checkout failed", err);
    await admin.rpc("release_order", { p_order_id: order.id, p_status: "cancelled" });
    redirect(`/deals/${listingId}?error=payment_setup`);
  }

  await admin
    .from("orders")
    .update({ stripe_checkout_session_id: session.id })
    .eq("id", order.id);

  redirect(session.url!);
}
