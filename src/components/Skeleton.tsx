// Shared loading placeholders. Each one matches the shape of the content it stands in for, so the
// layout does not jump when the real data arrives. Pulse is removed for users who prefer reduced motion.

export function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-full bg-ink/10 motion-reduce:animate-none ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="aspect-[5/4] animate-pulse bg-ink/10 motion-reduce:animate-none" />
      <div className="space-y-3 p-5">
        <Bar className="h-3 w-1/3" />
        <Bar className="h-5 w-4/5" />
        <Bar className="h-6 w-1/4" />
        <Bar className="h-1.5 w-full" />
      </div>
    </div>
  );
}

export function PageHeaderSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <Bar className="h-3 w-24" />
      <Bar className="h-12 w-2/3 rounded-2xl" />
      <Bar className="h-4 w-1/3" />
    </div>
  );
}

/** Use inside a route's loading.tsx. Announces loading to screen readers once, not per card. */
export function LoadingGrid({ label = "Loading", count = 6 }: { label?: string; count?: number }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-6xl px-6 pb-24 pt-14">
      <span className="sr-only">{label}…</span>
      <PageHeaderSkeleton />
      <div className="mt-10 h-[70px] animate-pulse rounded-3xl bg-white motion-reduce:animate-none" />
      <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
      </div>
    </div>
  );
}

export function DetailSkeleton({ label = "Loading deal" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-6xl px-6 pb-24 pt-10">
      <span className="sr-only">{label}…</span>
      <Bar className="h-4 w-28" />
      <div className="mt-8 grid gap-12 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="card overflow-hidden">
          <div className="aspect-[4/3] animate-pulse bg-ink/10 motion-reduce:animate-none sm:aspect-[16/11]" />
          <div className="space-y-4 p-8 sm:p-10">
            <Bar className="h-3 w-1/3" />
            <Bar className="h-10 w-3/4 rounded-2xl" />
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-2/3" />
          </div>
        </div>
        <div className="card space-y-4 p-6" aria-hidden="true">
          <Bar className="h-10 w-1/2" />
          <Bar className="h-12 w-full rounded-2xl" />
          <Bar className="h-4 w-full" />
          <Bar className="h-14 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ label = "Loading", rows = 4 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-6xl px-6 pb-24 pt-14">
      <span className="sr-only">{label}…</span>
      <PageHeaderSkeleton />
      <div className="mt-10 space-y-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="card flex items-center gap-5 p-5" aria-hidden="true">
            <div className="h-20 w-24 shrink-0 animate-pulse rounded-2xl bg-ink/10 motion-reduce:animate-none" />
            <div className="flex-1 space-y-3">
              <Bar className="h-4 w-2/5" />
              <Bar className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
