import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingCard } from "@/components/ListingCard";
import { Reveal } from "@/components/Reveal";
import { SearchBox } from "@/components/SearchBox";
import { Pagination } from "@/components/Pagination";
import { getFeed } from "@/lib/data";
import { CITIES } from "@/lib/config";

export const metadata: Metadata = { title: "Browse deals" };

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const city = CITIES.find((c) => c === params.city);
  const q = (params.q ?? "").slice(0, 80);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const { listings, hasMore, demo } = await getFeed({ city, q }, page);

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-14">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember">Browse</p>
        <h1 className="mt-3 text-5xl font-extrabold tracking-tight">Deals near you</h1>
        <p className="mt-3 text-muted">
          {listings.length} {listings.length === 1 ? "drop" : "drops"} on this page
          {demo && " · sample data (demo mode)"}
        </p>
      </Reveal>

      <form method="GET" className="mt-10 flex flex-wrap items-end gap-3 rounded-3xl bg-white p-4 shadow-[var(--shadow-card)]">
        <Suspense fallback={<div className="min-w-48 flex-1 h-[70px]" aria-hidden="true" />}>
          <SearchBox initialQuery={q} />
        </Suspense>
        <div className="min-w-44">
          <label htmlFor="city" className="label">City</label>
          <select id="city" name="city" defaultValue={city ?? ""} className="field">
            <option value="">All cities</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-ink">Apply</button>
      </form>

      {listings.length === 0 ? (
        <div className="card mt-12 p-12 text-center">
          <p className="text-xl font-bold">Nothing here yet.</p>
          <p className="mt-2 text-muted">Try another city or search term. New drops land throughout the evening.</p>
        </div>
      ) : (
        <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l, i) => (
            <ListingCard key={l.id} listing={l} index={i} />
          ))}
        </div>
      )}

      <Pagination
        basePath="/deals"
        params={{ q: q || undefined, city: city || undefined }}
        page={page}
        hasMore={hasMore}
      />
    </div>
  );
}
