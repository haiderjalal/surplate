import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListing } from "@/lib/data";
import { getViewer } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { ListingArt } from "@/components/PlaceholderArt";
import { Countdown } from "@/components/Countdown";
import { OrderPanel } from "@/components/OrderPanel";
import { Reveal } from "@/components/Reveal";
import { discountPercent, formatCents, formatTimeRange } from "@/lib/money";

const ERRORS: Record<string, string> = {
  insufficient_stock: "Not enough left for that quantity. Try a smaller order.",
  outside_order_window: "Ordering for this drop is not open right now.",
  listing_not_live: "This drop is no longer available.",
  restaurant_not_accepting_orders: "This restaurant is not taking orders yet.",
  invalid: "Please choose a valid quantity.",
  payment_setup: "Payment could not be started. Please try again in a moment.",
  unavailable: "This drop is unavailable right now.",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { listing } = await getListing(id);
  return { title: listing ? `${listing.title} · ${listing.restaurants?.name ?? ""}` : "Deal not found" };
}

export default async function DealPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; cancelled?: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  // Independent reads run in parallel: listing, query-string flags and the session.
  const [{ listing, demo }, sp, viewer] = await Promise.all([
    getListing(id),
    searchParams,
    isSupabaseConfigured() ? getViewer() : Promise.resolve(null),
  ]);
  if (!listing) notFound();
  const pct = discountPercent(listing.original_price_cents, listing.sale_price_cents);
  const now = Date.now();
  const orderable = now >= new Date(listing.order_opens_at).getTime() && now < new Date(listing.order_closes_at).getTime() && listing.status === "live";
  const upcoming = now < new Date(listing.order_opens_at).getTime();
  const left = Math.max(0, listing.quantity_left);

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/deals" className="transition hover:text-ember">← All deals</Link>
      </nav>

      {(sp.error || sp.cancelled) && (
        <p role="alert" className="mt-6 rounded-2xl bg-ember/10 px-5 py-3 text-sm font-medium text-ember-deep">
          {sp.error ? ERRORS[sp.error] ?? ERRORS.unavailable : "Checkout was cancelled. Your reservation has been released."}
        </p>
      )}

      <div className="mt-8 grid gap-12 lg:grid-cols-[1.25fr_0.75fr]">
        <Reveal>
          <div className="card overflow-hidden">
            <div className="relative aspect-[4/3] sm:aspect-[16/11]">
              <ListingArt id={listing.id} imagePath={listing.image_path} alt={listing.title} />
              <span className="absolute left-5 top-5 rounded-full bg-ember px-4 py-2 text-base font-extrabold text-white shadow-glow">
                −{pct}% off
              </span>
              {demo && <span className="absolute bottom-5 left-5 rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold text-cream">Sample</span>}
            </div>
            <div className="p-8 sm:p-10">
              <p className="text-sm font-semibold uppercase tracking-wider text-muted">
                {listing.restaurants?.name} · {listing.restaurants?.city}
                {listing.restaurants?.cuisine ? ` · ${listing.restaurants.cuisine}` : ""}
              </p>
              <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{listing.title}</h1>
              {listing.description && <p className="mt-5 text-lg leading-relaxed text-ink/75">{listing.description}</p>}

              {listing.dietary_tags.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Dietary tags">
                  {listing.dietary_tags.map((t) => (
                    <li key={t} className="rounded-full bg-mint px-3 py-1 text-sm font-semibold text-ink">{t}</li>
                  ))}
                </ul>
              )}

              <div className="mt-8 grid gap-4 rounded-3xl bg-cream p-6 sm:grid-cols-2">
                <Info label="Order window" value={`${upcoming ? "Opens" : "Closes"} ${new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date(upcoming ? listing.order_opens_at : listing.order_closes_at))}`} />
                <Info label="Pickup" value={formatTimeRange(listing.pickup_start, listing.pickup_end)} />
                <Info label="Remaining" value={`${left} of ${listing.quantity_total}`} />
                <Info label={orderable ? "Time left to order" : "Status"} value={orderable ? <Countdown to={listing.order_closes_at} prefix="" /> : upcoming ? "Not open yet" : "Closed"} />
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.15} className="lg:sticky lg:top-28 lg:self-start">
          <div className="mb-5">
            <p className="text-sm font-semibold text-muted">Price</p>
            <p className="mt-1 flex items-baseline gap-3">
              <span className="text-5xl font-extrabold tracking-tight text-ember">{formatCents(listing.sale_price_cents)}</span>
              <span className="text-lg text-muted line-through">{formatCents(listing.original_price_cents)}</span>
            </p>
          </div>
          <OrderPanel
            listingId={listing.id}
            salePriceCents={listing.sale_price_cents}
            quantityLeft={left}
            orderable={orderable && !demo}
            signedIn={Boolean(viewer)}
          />
          {demo && <p className="mt-4 text-center text-xs text-muted">Sample listing. Ordering is disabled in demo mode.</p>}
        </Reveal>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}
