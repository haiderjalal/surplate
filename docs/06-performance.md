# 06 · Performance and reliability

Goal: stay fast and responsive on slow phones and networks, and keep the app up under traffic spikes.

## What is implemented

| Area | Change | Where |
|---|---|---|
| Loading states | Skeletons shaped like the real content, per route. Screen readers get one status message | `src/components/Skeleton.tsx`, `src/app/**/loading.tsx` |
| Images | Served as AVIF or WebP, responsive `sizes`, lazy-loaded. Only the first hero image is `priority` | `next.config.ts` (`images`), `src/components/PlaceholderArt.tsx` |
| Image uploads | AVIF accepted in addition to JPEG, PNG and WebP | `src/lib/config.ts`, `supabase/migrations/0002_performance.sql` |
| Search | Debounced 350 ms, one URL change per pause | `src/components/SearchBox.tsx` |
| Pagination | 12 drops per page, server-side `range()`, one extra row to detect the next page (no count query) | `src/lib/data.ts`, `src/components/Pagination.tsx` |
| Duplicate calls | `getViewer()` and `getListing()` wrapped in React `cache()`, so layout, page and metadata share one lookup per request | `src/lib/auth.ts`, `src/lib/data.ts` |
| Parallel reads | Listing, search params and session fetched with `Promise.all` on the drop page | `src/app/deals/[id]/page.tsx` |
| Column selection | Explicit column lists everywhere. No `select("*")` on hot paths | `src/lib/data.ts`, `src/app/restaurant/page.tsx` |
| N+1 queries | Checkout uses one joined query (listing + restaurant), down from two. Expiry sweep is set-based SQL, not a per-row loop | `src/actions/orders.ts`, `0002_performance.sql` |
| Indexes | Foreign-key and dashboard indexes added in migration 0002 | `0002_performance.sql` |
| Static / ISR | Landing page prerendered and refreshed every 60 s. It no longer reads cookies, so it can be cached at the CDN | `src/app/page.tsx`, `src/components/AccountMenu.tsx` |
| Public client | Public reads use a cookie-free anon client (RLS still applies) | `src/lib/supabase/public.ts` |
| Background work | Push fan-out runs after the response with `after()`. The restaurant never waits on subscriber delivery | `src/actions/restaurant.ts` |
| Optimistic UI | Cancelling a drop updates the chip and button immediately | `src/components/ListingRow.tsx` |
| Compression | gzip on every response (`compress: true`). Vercel adds Brotli at the edge | `next.config.ts` |
| Browser caching | Long cache for `/brand/*` and favicon, `no-cache` for `sw.js`, one day for the manifest. Hashed `_next/static` assets are immutable by default | `next.config.ts` |
| Fonts | Self-hosted from `@fontsource`, Latin subset only. Only the weights used: Inter 400/500/600/700, Bricolage 700/800. Google Fonts removed, with its CSP origins | `src/app/layout.tsx`, `next.config.ts` |
| External APIs | Stripe: 10 s timeout, 2 retries, idempotency key on connected-account creation. Web Push: 8 s timeout | `src/lib/stripe.ts`, `src/lib/push.ts`, `src/actions/restaurant.ts` |
| Tracing | OpenTelemetry via `@vercel/otel`. Export is enabled by setting an OTLP endpoint | `src/instrumentation.ts` |
| Real-user metrics | Core Web Vitals (LCP, INP, CLS, FCP, TTFB) sent from each visitor's browser with `sendBeacon`. Logged as structured lines. No cookies or IPs stored | `src/components/WebVitals.tsx`, `src/app/api/vitals/route.ts` |
| Region | Functions pinned to `iad1`. **Set this to the region of your Supabase project** | `vercel.json` |

## What is not applicable to this app (and why it was skipped)

| Suggestion | Status | Reason |
|---|---|---|
| Redis caching | Not used | The app has no Redis. Public data is already cheap (ISR and indexed queries). Add Redis only if measurements show a need |
| AI token streaming | Not used | The app has no AI features |
| Database connection pooling | Not applicable | The app talks to Supabase over its HTTP API (PostgREST). It opens no direct Postgres connections. Supabase pools on its side |
| Third-party scripts after load | Not applicable | There are no third-party scripts. Fonts are self-hosted |
| Per-page JavaScript splitting | Already the default | Next.js App Router splits JavaScript per route automatically |
| List virtualization | Not needed | Lists are paginated to 12 items. Admin and account lists are capped at 50–200 rows |
| Autocomplete | Not present | The search has no suggestions endpoint, so there is nothing to debounce beyond the search box |
| Load balancing | Provided by the platform | Vercel distributes requests across instances. No application code is needed |
| CDN for static files | Provided by the platform | Vercel serves static files and ISR pages from its edge CDN. Supabase images are served from Supabase's CDN |
| Pages rendered at build time | Done for the landing page | Account, restaurant and drop pages depend on the signed-in user, so they render on request |

## Measurements (this sandbox)

Mobile viewport (390×844, DPR 2), Chromium, cache disabled, **simulated slow 4G (1.6 Mbps down, 150 ms latency) and 4× CPU throttling**. Production build, demo data.

| Page | TTFB | DOM ready | LCP | CLS | Transfer | Requests | Third-party hosts |
|---|---|---|---|---|---|---|---|
| `/` (static) | 152 ms | 630 ms | 1136 ms | 0.019 | 442 KB | 34 | none |
| `/deals` | 151 ms | 618 ms | 1012 ms | 0.018 | 412 KB | 32 | none |
| `/deals/[id]` | 151 ms | 606 ms | 960 ms | 0.018 | 420 KB | 33 | none |

LCP under 2.5 s is "good" in Google's Core Web Vitals. CLS under 0.1 is "good".

**Caveats**
- These numbers use demo data. Real drop photos go through the image optimizer, which has not been measured here.
- The sandbox cannot reach the Supabase host, so live-data pages could not be measured end to end. Measure against your real project before launch.
- Run the same test on your real devices and networks, and compare with the `web-vital` lines in your logs.

## How to re-measure

```bash
npm run build && npm start
# Chrome DevTools → Performance → CPU 4× slowdown, Network: Slow 4G, mobile viewport, "Disable cache"
# Or Lighthouse (mobile preset) against the production URL
```

## Deployment notes

1. Run `supabase/migrations/0002_performance.sql` after `0001_init.sql`.
2. Set `vercel.json` → `regions` to the region of your Supabase project. Keep functions close to the database. The default `iad1` is a guess.
3. To send traces, set `OTEL_EXPORTER_OTLP_ENDPOINT` (and headers if your provider needs them).
4. `NEXT_PUBLIC_*` variables are inlined at build time, so set them before `next build`. Vercel does this automatically.
