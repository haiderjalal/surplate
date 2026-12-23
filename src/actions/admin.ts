"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminSettingsSchema, formToObject, parseForm } from "@/lib/validation";

async function assertAdmin() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");
}

export async function approveRestaurantAction(formData: FormData) {
  await assertAdmin();
  const id = String(formData.get("restaurantId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin?error=invalid");

  const admin = createAdminClient();
  await admin
    .from("restaurants")
    .update({ status: "approved", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending");
  revalidatePath("/admin");
  redirect("/admin?approved=1");
}

export async function suspendRestaurantAction(formData: FormData) {
  await assertAdmin();
  const id = String(formData.get("restaurantId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin?error=invalid");

  const admin = createAdminClient();
  await admin.from("restaurants").update({ status: "suspended" }).eq("id", id);
  revalidatePath("/admin");
  redirect("/admin?suspended=1");
}

export async function updateFeesAction(formData: FormData) {
  await assertAdmin();
  const parsed = parseForm(adminSettingsSchema, formToObject(formData));
  if (!parsed.success) redirect("/admin?error=fees");

  const admin = createAdminClient();
  await admin
    .from("platform_settings")
    .update({
      commission_bps: Math.round(parsed.data.commissionPercent * 100),
      customer_fee_bps: Math.round(parsed.data.customerFeePercent * 100),
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);
  revalidatePath("/admin");
  redirect("/admin?fees=saved");
}

export async function expireNowAction() {
  await assertAdmin();
  const admin = createAdminClient();
  await admin.rpc("expire_stale");
  revalidatePath("/admin");
  redirect("/admin?expired=1");
}
