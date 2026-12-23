import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { createAdminClient } from "./supabase/admin";
import { requiredEnv } from "./env";

let configured = false;
function configure() {
  if (configured) return;
  setVapidDetails(
    requiredEnv("VAPID_SUBJECT"),
    requiredEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
    requiredEnv("VAPID_PRIVATE_KEY"),
  );
  configured = true;
}

export type NewListingAlert = {
  listingId: string;
  title: string;
  restaurantName: string;
  city: string;
  percentOff: number;
};

/**
 * Sends a "new surplus just dropped" push to every subscriber in the same city
 * (plus subscribers who chose "all cities"). Expired endpoints (404/410) are pruned.
 * Runs server-side with the service role, after the listing insert has succeeded.
 */
export async function notifyNewListing(alert: NewListingAlert): Promise<{ sent: number; pruned: number }> {
  if (!process.env.VAPID_PRIVATE_KEY) return { sent: 0, pruned: 0 }; // push disabled in this environment
  configure();

  const admin = createAdminClient();
  const [cityMatch, allCities] = await Promise.all([
    admin.from("push_subscriptions").select("id, endpoint, p256dh, auth_key").eq("city", alert.city).limit(5000),
    admin.from("push_subscriptions").select("id, endpoint, p256dh, auth_key").is("city", null).limit(5000),
  ]);
  const subs = [...(cityMatch.data ?? []), ...(allCities.data ?? [])];

  const payload = JSON.stringify({
    title: `${alert.percentOff}% off at ${alert.restaurantName}`,
    body: `${alert.title} just dropped in ${alert.city}. Order before the window closes.`,
    url: `/deals/${alert.listingId}`,
    tag: `listing-${alert.listingId}`,
  });

  let sent = 0;
  const expired: string[] = [];
  for (let i = 0; i < subs.length; i += 50) {
    const batch = subs.slice(i, i + 50);
    const results = await Promise.allSettled(
      batch.map((s) =>
        sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth_key } },
          payload,
          { TTL: 60 * 60, urgency: "normal", timeout: 8_000 },
        ),
      ),
    );
    results.forEach((r, idx) => {
      if (r.status === "fulfilled") sent += 1;
      else {
        const code = (r.reason as { statusCode?: number })?.statusCode;
        if (code === 404 || code === 410) expired.push(batch[idx].id);
      }
    });
  }

  if (expired.length) await admin.from("push_subscriptions").delete().in("id", expired);
  return { sent, pruned: expired.length };
}
