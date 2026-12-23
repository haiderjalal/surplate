import Link from "next/link";
import { Hero } from "@/components/Hero";
import { Marquee } from "@/components/Marquee";
import { ListingCard } from "@/components/ListingCard";
import { Reveal } from "@/components/Reveal";
import { getFeed } from "@/lib/data";
import { DEFAULT_FEES } from "@/lib/config";
import { formatCents, splitOrder } from "@/lib/money";

// Public page: rendered once, cached at the CDN, refreshed every 60 seconds.
export const revalidate = 60;

export default async function HomePage() {
  const { listings } = await getFeed();
  const featured = listings.slice(0, 6);

  // Worked example for the "transparent math" section. Same formula as the database.
  const example = splitOrder(1200, 1, DEFAULT_FEES.commissionBps, DEFAULT_FEES.customerFeeBps);

  return (
    <>
      <div className="pt-4">
        <Hero featured={listings} />
      </div>

      <div className="mt-16">
        <Marquee />
      </div>

      {/* Live drops */}
      <section className="mx-auto max-w-6xl px-6 py-24" aria-labelledby="drops-heading">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember">Live now</p>
            <h2 id="drops-heading" className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Tonight&apos;s drops
            </h2>
            <p className="mt-3 max-w-xl text-muted">Each drop has its own order window. Once it closes, it closes.</p>
          </div>
          <Link href="/deals" className="btn btn-ink">See all deals <span aria-hidden="true">→</span></Link>
        </Reveal>

        {featured.length > 0 ? (
          <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((l, i) => (
              <ListingCard key={l.id} listing={l} index={i} />
            ))}
          </div>
        ) : (
          <Reveal className="card mt-12 p-10 text-center">
            <p className="text-lg font-semibold">No drops right now.</p>
            <p className="mt-2 text-muted">Turn on alerts and we will tell you the moment one lands near you.</p>
            <Link href="/account" className="btn btn-primary mt-6">Turn on alerts</Link>
          </Reveal>
        )}
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-28 mx-auto max-w-6xl px-6 py-24" aria-labelledby="how-heading">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember">How it works</p>
          <h2 id="how-heading" className="mt-3 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Three steps from closing time to your table.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", t: "Restaurants list surplus", d: "They add the dish, a photo, how many, the price, and the window in which customers can order." },
            { n: "02", t: "You reserve in the window", d: "Pick a drop and pay securely with Stripe. Stock is held while you check out, then released if you walk away." },
            { n: "03", t: "Collect with your code", d: "A six-digit pickup code appears in your account. Show it at the counter. The restaurant confirms it and the drop is done." },
          ].map((s, i) => (
            <Reveal key={s.n} delay={i * 0.12}>
              <div className="card group h-full p-8 transition duration-500 hover:-translate-y-2">
                <span className="font-display text-6xl font-extrabold text-ember/25 transition group-hover:text-ember">{s.n}</span>
                <h3 className="mt-6 text-2xl font-bold">{s.t}</h3>
                <p className="mt-3 leading-relaxed text-muted">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Transparent math */}
      <section className="mx-auto max-w-6xl px-6 pb-24" aria-labelledby="math-heading">
        <div className="grid items-center gap-12 rounded-[40px] bg-ink p-8 text-cream sm:p-14 lg:grid-cols-2">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-saffron">No hidden maths</p>
            <h2 id="math-heading" className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Everyone sees the same numbers.
            </h2>
            <p className="mt-5 max-w-md text-cream/70">
              Example: a $24.00 meal listed at 50% off. The customer pays the sale price plus a small service fee. The
              restaurant receives the sale price minus the commission. Rates are set by the platform and shown before you pay.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="rounded-3xl bg-white/5 p-7 ring-1 ring-white/10">
              <dl className="space-y-4 text-[0.98rem]">
                <Line label="Regular price" value={formatCents(2400)} muted />
                <Line label="Sale price (50% off)" value={formatCents(1200)} />
                <Line label={`Customer service fee (${DEFAULT_FEES.customerFeeBps / 100}%)`} value={formatCents(example.customerFee)} />
                <div className="h-px bg-white/10" />
                <Line label="Customer pays" value={formatCents(example.total)} strong />
                <Line label={`Restaurant commission (${DEFAULT_FEES.commissionBps / 100}%)`} value={`−${formatCents(example.commission)}`} muted />
                <Line label="Restaurant receives" value={formatCents(example.restaurantPayout)} strong accent />
              </dl>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Restaurants */}
      <section className="mx-auto max-w-6xl px-6 pb-24" aria-labelledby="restaurants-heading">
        <Reveal>
          <div className="surface-dusk noise relative overflow-hidden rounded-[40px] p-10 text-cream sm:p-16">
            <div className="relative z-10 grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-center">
              <div>
                <h2 id="restaurants-heading" className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                  Turn closing-time leftovers into revenue.
                </h2>
                <p className="mt-5 max-w-lg text-cream/75">
                  Add a drop in under two minutes. Set the discount, quantity and window. We notify nearby customers
                  and you pay only a commission on what sells.
                </p>
                <ul className="mt-6 space-y-2 text-sm text-cream/80">
                  <li>✓ Stripe Express payouts</li>
                  <li>✓ Pickup codes verified on your dashboard</li>
                  <li>✓ Cancel a drop any time before pickup</li>
                </ul>
              </div>
              <div className="flex flex-col gap-3 md:items-end">
                <Link href="/auth/signup?role=restaurant" className="btn btn-primary btn-lg">Become a partner</Link>
                <Link href="/restaurant" className="btn btn-light">Restaurant dashboard</Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Food safety */}
      <section id="safety" className="scroll-mt-28 mx-auto max-w-6xl px-6 pb-28" aria-labelledby="safety-heading">
        <Reveal>
          <div className="grid gap-10 md:grid-cols-3">
            <div className="md:col-span-1">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember">Food safety</p>
              <h2 id="safety-heading" className="mt-3 text-3xl font-extrabold tracking-tight">Safe by design.</h2>
            </div>
            <div className="md:col-span-2 grid gap-5 sm:grid-cols-2">
              {[
                ["Allergens & diets", "Every drop carries dietary tags. Restaurants must list allergens in the description."],
                ["Temperature rules", "Hot food stays hot, cold food stays cold. Restaurants follow their local health code."],
                ["Clear pickup windows", "Food is only handed over inside the stated window, with the customer's code."],
                ["Refunds that work", "If a drop was not as described, report it within 24 hours for a review."],
              ].map(([t, d]) => (
                <div key={t} className="rounded-3xl bg-white p-6 shadow-[var(--shadow-card)]">
                  <h3 className="font-bold">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}

function Line({ label, value, strong = false, muted = false, accent = false }: { label: string; value: string; strong?: boolean; muted?: boolean; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-6">
      <dt className={muted ? "text-cream/55" : "text-cream/85"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-xl font-extrabold" : ""} ${accent ? "text-saffron" : ""}`}>{value}</dd>
    </div>
  );
}
