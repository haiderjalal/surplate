import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatCents, formatTimeRange } from "@/lib/money";
import { PushToggle } from "@/components/PushToggle";
import { Reveal } from "@/components/Reveal";
import type { Order } from "@/types";

export const metadata: Metadata = { title: "My orders" };

const STATUS_LABEL: Record<Order["status"], string> = {
  pending_payment: "Awaiting payment",
  paid: "Ready for pickup",
  picked_up: "Picked up",
  cancelled: "Cancelled",
  expired: "Expired",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const viewer = await requireRole(["customer", "restaurant", "admin"], "/account");
  const sp = await searchParams;
  const supabase = await createClient();

  // RLS limits this to the viewer's own orders. Snapshot columns mean no joins are needed.
  const { data } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  const orders = (data ?? []) as Order[];

  const ready = orders.filter((o) => o.status === "paid");
  const history = orders.filter((o) => o.status !== "paid" && o.status !== "pending_payment");

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-14">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember">Your account</p>
        <h1 className="mt-3 text-5xl font-extrabold tracking-tight">
          Hi{viewer.fullName ? `, ${viewer.fullName.split(" ")[0]}` : ""}.
        </h1>
        <p className="mt-3 text-muted">{viewer.email}</p>
      </Reveal>

      {sp.order && (
        <p role="status" className="mt-8 rounded-2xl bg-mint px-5 py-4 text-sm font-semibold">
          Payment received. Your pickup code is below.
        </p>
      )}

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-10">
          <section aria-labelledby="ready-heading">
            <h2 id="ready-heading" className="text-2xl font-extrabold">Ready to collect</h2>
            {ready.length === 0 ? (
              <EmptyCard
                title="Nothing to collect yet"
                body="Reserve a drop and your six-digit code will appear here."
                href="/deals"
                cta="Browse deals"
              />
            ) : (
              <ul className="mt-6 grid gap-6 md:grid-cols-2">
                {ready.map((o, i) => (
                  <Reveal key={o.id} delay={i * 0.06}>
                    <li className="card relative overflow-hidden p-7">
                      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-saffron/30 blur-2xl" aria-hidden="true" />
                      <p className="relative text-xs font-semibold uppercase tracking-wider text-muted">{o.restaurant_name}</p>
                      <h3 className="relative mt-1 text-xl font-bold">{o.listing_title} × {o.quantity}</h3>
                      <p className="relative mt-2 text-sm text-muted">Pickup {formatTimeRange(o.pickup_start, o.pickup_end)}</p>
                      <div className="relative mt-6 rounded-2xl bg-ink p-5 text-center text-cream">
                        <p className="text-xs uppercase tracking-[0.2em] text-cream/60">Pickup code</p>
                        <p className="mt-1 font-mono text-4xl font-bold tracking-[0.25em] tabular-nums">{o.pickup_code}</p>
                      </div>
                      <p className="relative mt-4 text-xs text-muted">Show this code at the counter. Do not share it before pickup.</p>
                    </li>
                  </Reveal>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="text-2xl font-extrabold">History</h2>
            {history.length === 0 ? (
              <p className="mt-4 text-muted">No past orders yet.</p>
            ) : (
              <div className="card mt-6 divide-y divide-ink/10 overflow-hidden">
                {history.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div>
                      <p className="font-semibold">{o.listing_title} × {o.quantity}</p>
                      <p className="text-sm text-muted">{o.restaurant_name} · {new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold tabular-nums">{formatCents(o.total_cents)}</p>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{STATUS_LABEL[o.status]}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <PushToggle />
          <div className="card p-6">
            <h2 className="text-lg font-bold">Save more</h2>
            <p className="mt-2 text-sm text-muted">Drops go fast. Turn on alerts so you see them the moment they land.</p>
            <Link href="/deals" className="btn btn-ink mt-5 w-full">Browse live deals</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function EmptyCard({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="card mt-6 p-10 text-center">
      <p className="text-lg font-bold">{title}</p>
      <p className="mt-2 text-muted">{body}</p>
      <Link href={href} className="btn btn-primary mt-6">{cta}</Link>
    </div>
  );
}
