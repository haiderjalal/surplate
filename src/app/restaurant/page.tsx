import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cancelListingAction, completePickupAction, startStripeOnboardingAction } from "@/actions/restaurant";
import { formatCents, formatTimeRange, discountPercent } from "@/lib/money";
import { ListingArt } from "@/components/PlaceholderArt";
import { Reveal } from "@/components/Reveal";
import type { Listing, Order, Restaurant } from "@/types";

export const metadata: Metadata = { title: "Restaurant dashboard" };

type Notice = { tone: "ok" | "warn"; text: string };

const PICKUP_NOTICES: Record<string, Notice> = {
  ok: { tone: "ok", text: "Pickup confirmed. Order marked as collected." },
  invalid: { tone: "warn", text: "Enter the customer's six-digit code." },
  notfound: { tone: "warn", text: "No paid order matches that code for your restaurant." },
};
const ERROR_NOTICES: Record<string, Notice> = {
  not_approved: { tone: "warn", text: "Your restaurant needs approval before you can publish drops." },
  cancel: { tone: "warn", text: "That drop could not be cancelled. It may already be closed." },
};

function pickNotices(sp: Record<string, string | undefined>): Notice[] {
  const out: Notice[] = [];
  if (sp.welcome === "1") out.push({ tone: "ok", text: "Restaurant created. Next, connect payouts and wait for approval." });
  if (sp.listed === "1") out.push({ tone: "ok", text: "Drop published. Nearby customers are being notified." });
  if (sp.cancelled === "1") out.push({ tone: "ok", text: "Drop cancelled. Paid orders stay valid." });
  if (sp.stripe === "returned") out.push({ tone: "ok", text: "Payout setup saved. Payments turn on once Stripe confirms your account." });
  if (sp.stripe === "refresh") out.push({ tone: "warn", text: "Your payout link expired. Start setup again to continue." });
  if (sp.pickup && PICKUP_NOTICES[sp.pickup]) out.push(PICKUP_NOTICES[sp.pickup]);
  if (sp.error && ERROR_NOTICES[sp.error]) out.push(ERROR_NOTICES[sp.error]);
  return out;
}

export default async function RestaurantDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireRole(["restaurant"], "/restaurant");
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: restaurantRow } = await supabase
    .from("restaurants")
    .select("id, owner_id, name, slug, description, cuisine, address, city, status, stripe_charges_enabled, created_at")
    .maybeSingle();
  if (!restaurantRow) redirect("/restaurant/onboarding");
  const restaurant = restaurantRow as Restaurant;

  const [{ data: listingRows }, { data: orderRows }] = await Promise.all([
    supabase.from("listings").select("*").eq("restaurant_id", restaurant.id).order("created_at", { ascending: false }).limit(60),
    supabase.from("orders").select("*").eq("restaurant_id", restaurant.id).in("status", ["paid", "picked_up"]).order("created_at", { ascending: false }).limit(60),
  ]);
  const listings = (listingRows ?? []) as Listing[];
  const orders = (orderRows ?? []) as Order[];

  const activeDrops = listings.filter((l) => l.status === "live").length;
  const paidOrders = orders.filter((o) => o.status === "paid").length;
  const payout = orders.reduce((sum, o) => sum + o.restaurant_payout_cents, 0);

  const notices = pickNotices(sp);

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-14">
      <Reveal className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember">Restaurant dashboard</p>
          <h1 className="mt-3 text-5xl font-extrabold tracking-tight">{restaurant.name}</h1>
          <p className="mt-2 text-muted">{restaurant.address}, {restaurant.city}</p>
        </div>
        {restaurant.status === "approved" && restaurant.stripe_charges_enabled && (
          <Link href="/restaurant/listings/new" className="btn btn-primary btn-lg">+ New drop</Link>
        )}
      </Reveal>

      <div className="mt-8 space-y-3">
        {notices.map((n) => (
          <p key={n.text} role="status" className={`rounded-2xl px-5 py-3.5 text-sm font-semibold ${n.tone === "ok" ? "bg-mint" : "bg-ember/10 text-ember-deep"}`}>
            {n.text}
          </p>
        ))}
        {restaurant.status !== "approved" && (
          <Banner tone="warn" title="Awaiting approval" body="Our team reviews each partner before they go live. You'll be able to publish drops once approved." />
        )}
        {restaurant.status === "approved" && !restaurant.stripe_charges_enabled && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ink p-6 text-cream">
            <div>
              <p className="font-bold">Connect payouts to start selling</p>
              <p className="text-sm text-cream/70">Stripe Express takes about five minutes. You keep the sale price minus commission.</p>
            </div>
            <form action={startStripeOnboardingAction}>
              <button type="submit" className="btn btn-primary">Set up payouts</button>
            </form>
          </div>
        )}
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-3">
        <Stat label="Live drops" value={String(activeDrops)} />
        <Stat label="Ready for pickup" value={String(paidOrders)} />
        <Stat label="Your payout (paid orders)" value={formatCents(payout)} />
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="drops-heading" className="space-y-5">
          <h2 id="drops-heading" className="text-2xl font-extrabold">Your drops</h2>
          {listings.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-lg font-bold">No drops yet</p>
              <p className="mt-2 text-muted">Add tonight&apos;s surplus. It takes under two minutes.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {listings.map((l) => {
                const pct = discountPercent(l.original_price_cents, l.sale_price_cents);
                const canCancel = l.status === "live" || l.status === "sold_out";
                return (
                  <li key={l.id} className="card flex gap-5 p-4">
                    <div className="h-24 w-28 shrink-0 overflow-hidden rounded-2xl">
                      <ListingArt id={l.id} imagePath={l.image_path} alt={l.title} />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-lg font-bold">{l.title}</h3>
                        <StatusChip status={l.status} />
                      </div>
                      <p className="text-sm text-muted">
                        <span className="font-semibold text-ember">{formatCents(l.sale_price_cents)}</span> · −{pct}% · {l.quantity_left}/{l.quantity_total} left
                      </p>
                      <p className="text-xs text-muted">{formatTimeRange(l.pickup_start, l.pickup_end)}</p>
                      {canCancel && (
                        <form action={cancelListingAction} className="mt-auto">
                          <input type="hidden" name="listingId" value={l.id} />
                          <button type="submit" className="text-sm font-semibold text-ember-deep underline-offset-4 hover:underline">Cancel drop</button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="pickup-heading" className="space-y-6">
          <div className="card p-6">
            <h2 id="pickup-heading" className="text-xl font-bold">Confirm pickup</h2>
            <p className="mt-1 text-sm text-muted">Ask for the six-digit code from the customer&apos;s account.</p>
            <form action={completePickupAction} className="mt-5 flex gap-3">
              <input type="hidden" name="restaurantId" value={restaurant.id} />
              <label className="sr-only" htmlFor="code">Pickup code</label>
              <input id="code" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" placeholder="000000" required className="field font-mono text-lg tracking-[0.2em]" />
              <button type="submit" className="btn btn-ink">Confirm</button>
            </form>
          </div>

          <div className="card p-6">
            <h2 className="text-xl font-bold">Ready & collected</h2>
            {orders.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Paid orders appear here after checkout.</p>
            ) : (
              <ul className="mt-4 divide-y divide-ink/10">
                {orders.slice(0, 12).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{o.listing_title} × {o.quantity}</p>
                      <p className="text-xs text-muted">{o.status === "picked_up" ? "Collected" : `Code ${o.pickup_code}`}</p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatCents(o.restaurant_payout_cents)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-6">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-2 text-3xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}

function Banner({ tone, title, body }: { tone: "ok" | "warn"; title: string; body: string }) {
  return (
    <div className={`rounded-3xl p-6 ${tone === "warn" ? "bg-saffron/25" : "bg-mint"}`}>
      <p className="font-bold">{title}</p>
      <p className="mt-1 text-sm text-ink/75">{body}</p>
    </div>
  );
}

function StatusChip({ status }: { status: Listing["status"] }) {
  const map: Record<Listing["status"], [string, string]> = {
    live: ["Live", "bg-emerald-100 text-emerald-800"],
    sold_out: ["Sold out", "bg-ink/10 text-ink"],
    expired: ["Expired", "bg-ink/10 text-muted"],
    cancelled: ["Cancelled", "bg-ember/15 text-ember-deep"],
  };
  const [label, cls] = map[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{label}</span>;
}
