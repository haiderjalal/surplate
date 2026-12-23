import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { approveRestaurantAction, expireNowAction, suspendRestaurantAction, updateFeesAction } from "@/actions/admin";
import { formatCents } from "@/lib/money";
import { Reveal } from "@/components/Reveal";
import type { Restaurant } from "@/types";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireRole(["admin"], "/admin");
  const sp = await searchParams;

  // The service role is used only after requireRole() has verified the admin role.
  const admin = createAdminClient();
  const [{ data: restaurants }, { data: settings }, { data: orders }] = await Promise.all([
    admin.from("restaurants").select("id, name, city, status, cuisine, address, created_at, stripe_charges_enabled").order("created_at", { ascending: false }).limit(200),
    admin.from("platform_settings").select("commission_bps, customer_fee_bps").eq("id", 1).single(),
    admin.from("orders").select("status, total_cents, commission_cents").limit(5000),
  ]);

  const list = (restaurants ?? []) as (Restaurant & { stripe_charges_enabled: boolean })[];
  const pending = list.filter((r) => r.status === "pending");
  const approved = list.filter((r) => r.status === "approved");
  const paid = (orders ?? []).filter((o) => o.status === "paid" || o.status === "picked_up");
  const gross = paid.reduce((s, o) => s + o.total_cents, 0);
  const platformRevenue = paid.reduce((s, o) => s + o.commission_cents, 0);

  const notice = sp.approved ? "Restaurant approved." : sp.suspended ? "Restaurant suspended." : sp.fees ? "Fees saved." : sp.expired ? "Expired orders and listings released." : null;

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-14">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember">Admin</p>
        <h1 className="mt-3 text-5xl font-extrabold tracking-tight">Operations</h1>
      </Reveal>

      {notice && <p role="status" className="mt-8 rounded-2xl bg-mint px-5 py-3.5 text-sm font-semibold">{notice}</p>}

      <div className="mt-10 grid gap-5 sm:grid-cols-4">
        <Stat label="Pending approvals" value={String(pending.length)} />
        <Stat label="Approved restaurants" value={String(approved.length)} />
        <Stat label="Gross paid volume" value={formatCents(gross)} />
        <Stat label="Platform revenue" value={formatCents(platformRevenue)} accent />
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="pending-heading" className="space-y-4">
          <h2 id="pending-heading" className="text-2xl font-extrabold">Awaiting review</h2>
          {pending.length === 0 ? (
            <p className="card p-6 text-muted">Nothing waiting. Nice.</p>
          ) : (
            <ul className="space-y-3">
              {pending.map((r) => (
                <li key={r.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-bold">{r.name}</p>
                    <p className="text-sm text-muted">{r.cuisine ?? "—"} · {r.address}, {r.city}</p>
                  </div>
                  <form action={approveRestaurantAction}>
                    <input type="hidden" name="restaurantId" value={r.id} />
                    <button type="submit" className="btn btn-primary btn-sm">Approve</button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <h2 className="pt-6 text-2xl font-extrabold">All restaurants</h2>
          <ul className="card divide-y divide-ink/10 overflow-hidden">
            {list.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <div>
                  <p className="font-semibold">{r.name} <span className="font-normal text-muted">· {r.city}</span></p>
                  <p className="text-xs text-muted">
                    {r.status} · payouts {r.stripe_charges_enabled ? "enabled" : "not enabled"}
                  </p>
                </div>
                {r.status === "approved" && (
                  <form action={suspendRestaurantAction}>
                    <input type="hidden" name="restaurantId" value={r.id} />
                    <button type="submit" className="text-xs font-semibold text-ember-deep hover:underline">Suspend</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-8">
          <section className="card p-6">
            <h2 className="text-xl font-bold">Commission & fees</h2>
            <p className="mt-1 text-sm text-muted">Applied to new orders. Existing orders keep the rates they were created with.</p>
            <form action={updateFeesAction} className="mt-6 space-y-4">
              <div>
                <label className="label" htmlFor="commissionPercent">Restaurant commission (%)</label>
                <input id="commissionPercent" name="commissionPercent" type="number" min={0} max={30} step="0.01" required defaultValue={(settings?.commission_bps ?? 1500) / 100} className="field" />
              </div>
              <div>
                <label className="label" htmlFor="customerFeePercent">Customer service fee (%)</label>
                <input id="customerFeePercent" name="customerFeePercent" type="number" min={0} max={10} step="0.01" required defaultValue={(settings?.customer_fee_bps ?? 500) / 100} className="field" />
              </div>
              <button type="submit" className="btn btn-ink w-full">Save fees</button>
            </form>
          </section>

          <section className="card p-6">
            <h2 className="text-xl font-bold">Maintenance</h2>
            <p className="mt-1 text-sm text-muted">No scheduled sweep is configured. Run it manually to release abandoned holds and close finished drops.</p>
            <form action={expireNowAction} className="mt-5">
              <button type="submit" className="btn btn-ghost w-full">Release expired holds now</button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="card p-6">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={`mt-2 text-3xl font-extrabold tabular-nums ${accent ? "text-ember" : ""}`}>{value}</p>
    </div>
  );
}
