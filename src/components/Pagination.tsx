import Link from "next/link";

/** Previous / next links that keep the current filters. Plain links, so they work without JavaScript. */
export function Pagination({
  basePath,
  params,
  page,
  hasMore,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  hasMore: boolean;
}) {
  if (page === 1 && !hasMore) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-4">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className="btn btn-ghost btn-sm">← Previous</Link>
      ) : (
        <span className="btn btn-ghost btn-sm opacity-40" aria-disabled="true">← Previous</span>
      )}
      <span className="text-sm font-semibold tabular-nums text-muted">Page {page}</span>
      {hasMore ? (
        <Link href={href(page + 1)} rel="next" className="btn btn-ink btn-sm">Next →</Link>
      ) : (
        <span className="btn btn-ink btn-sm opacity-40" aria-disabled="true">Next →</span>
      )}
    </nav>
  );
}
