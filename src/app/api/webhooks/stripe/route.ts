import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { requiredEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

// Node runtime is required: signature verification needs the raw request body.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, requiredEnv("STRIPE_WEBHOOK_SECRET"));
  } catch {
    // Never echo details back to the caller.
    return new Response("Invalid signature", { status: 400 });
  }

  const admin = createAdminClient();

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status !== "paid") break;
      const paymentIntent =
        typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
      // Idempotent: only moves pending_payment -> paid.
      const { error } = await admin.rpc("mark_order_paid", {
        p_session_id: session.id,
        p_payment_intent: paymentIntent,
      });
      if (error) {
        console.error("mark_order_paid failed", error.message);
        return new Response("Retry", { status: 500 }); // Stripe retries on 5xx
      }
      break;
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const { data: order } = await admin
        .from("orders")
        .select("id")
        .eq("stripe_checkout_session_id", session.id)
        .maybeSingle();
      if (order) await admin.rpc("release_order", { p_order_id: order.id, p_status: "expired" });
      break;
    }

    case "account.updated": {
      const account = event.data.object as Stripe.Account;
      await admin
        .from("restaurants")
        .update({ stripe_charges_enabled: Boolean(account.charges_enabled) })
        .eq("stripe_account_id", account.id);
      break;
    }

    default:
      // Unhandled events are acknowledged so Stripe does not retry them.
      break;
  }

  return new Response("ok", { status: 200 });
}
