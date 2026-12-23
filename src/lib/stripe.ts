import "server-only";
import Stripe from "stripe";
import { requiredEnv } from "./env";

let cached: Stripe | null = null;

/** Stripe client (server only). Uses the account's pinned API version. */
export function getStripe(): Stripe {
  if (cached) return cached;
  cached = new Stripe(requiredEnv("STRIPE_SECRET_KEY"), {
    typescript: true,
    // Fail fast instead of hanging a request. Retry transient network errors twice (safe: calls use idempotency keys).
    timeout: 10_000,
    maxNetworkRetries: 2,
    appInfo: { name: "Surplate", version: "0.1.0" },
  });
  return cached;
}
