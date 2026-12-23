"use server";

import { createClient } from "@/lib/supabase/server";
import { pushSubscriptionSchema } from "@/lib/validation";

export type PushResult = { ok: true } | { ok: false; error: string };

/** Stores a browser push subscription for the signed-in customer. Upserts on endpoint. */
export async function savePushSubscriptionAction(input: unknown): Promise<PushResult> {
  const parsed = pushSubscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid subscription" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to get alerts" };

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      profile_id: user.id,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth_key: parsed.data.keys.auth,
      city: parsed.data.city,
    },
    { onConflict: "endpoint" },
  );
  if (error) return { ok: false, error: "Could not save alert settings" };
  return { ok: true };
}

export async function removePushSubscriptionAction(endpoint: string): Promise<PushResult> {
  if (!endpoint.startsWith("https://") || endpoint.length > 2048) return { ok: false, error: "Invalid endpoint" };
  const supabase = await createClient();
  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return error ? { ok: false, error: "Could not remove" } : { ok: true };
}
