import "server-only";
import Stripe from "stripe";
import { requiredEnv } from "./env";

let cached: Stripe | null = null;

/** Stripe client (server only). Uses the account's pinned API version. */
export function getStripe(): Stripe {
  if (cached) return cached;
  cached = new Stripe(requiredEnv("STRIPE_SECRET_KEY"), {
    typescript: true,
    appInfo: { name: "Surplate", version: "0.1.0" },
  });
  return cached;
}
