# 02 · Architecture

## Stack

| Layer | Choice | Why |
|---|---|---|
| Web app | **Next.js 16** (App Router, Server Components, Server Actions, `proxy.ts`) | Server rendering for SEO on deal pages; server actions keep payment and stock logic off the client |
| UI | **React 19**, **Tailwind CSS 4**, custom design tokens | Fast iteration, consistent brand tokens in one CSS file |
| Motion | **motion** (Motion for React) | Spring physics, scroll reveals, layout-safe hover animation; respects `prefers-reduced-motion` |
| Database / Auth / Storage | **Supabase** (Postgres, Auth, Storage) | Postgres with Row Level Security, email auth, public image bucket with per-restaurant write rules |
| Payments | **Stripe Checkout** + **Stripe Connect (Express)** | Destination charges send the restaurant's share and keep the platform fee in one transaction |
| Notifications | **Web Push** (VAPID) via `web-push`, service worker `public/sw.js` | No app install needed; works on Android and desktop, iOS 16.4+ when added to home screen |
| Validation | **zod 4** | One schema per form/action, same rules on every entry point |
| Hosting | **Vercel** (or any Node host) + Supabase cloud | No cron schedule configured (Vercel Hobby allows only daily cron jobs) |

## Repository layout

```
surplate/
├── brand/                     Brand guidelines and brand book (HTML + Markdown)
├── docs/                      This documentation set
├── public/
│   ├── brand/                 Logo SVGs, social card
│   ├── favicon.svg, manifest.webmanifest, sw.js
├── supabase/migrations/       0001_init.sql: schema, RLS, functions, storage policies
├── src/
│   ├── app/                   Routes (pages, route handlers)
│   │   ├── page.tsx           Landing
│   │   ├── deals/             Browse and detail
│   │   ├── account/           Customer orders and pickup codes
│   │   ├── restaurant/        Partner dashboard, onboarding, new drop
│   │   ├── admin/             Operations console
│   │   ├── auth/              Login, signup, email callback
│   │   └── api/
│   │       ├── webhooks/stripe/        Verified Stripe events
│   │       └── cron/expire-listings/   Bearer-protected sweep (no schedule configured)
│   ├── actions/               Server Actions (auth, restaurant, orders, push, admin)
│   ├── components/            UI and motion components
│   ├── lib/                   config, env, money, validation, data, stripe, push, supabase clients
│   ├── proxy.ts               Session refresh and route guards
│   └── types/                 Shared row types
├── next.config.ts             Security headers and CSP
└── .env.example               Every variable, with comments
```

## Key flows

### 1. Restaurant publishes a drop
1. Restaurant submits `ListingForm` → `createListingAction` (server).
2. Action re-validates with `listingSchema` (zod), including order and pickup windows.
3. Optional photo uploads to bucket `listing-images` as `<restaurant_id>/<uuid>.<ext>`. Storage policy allows the write only if the restaurant belongs to the caller.
4. Insert via the **user-scoped** client. RLS allows it only for approved restaurants and only the columns granted.
5. The action calls `notifyNewListing` (service role) to load subscribers for that city and "all cities", sends Web Push in batches of 50, and prunes dead endpoints.
6. Push failures never block publishing (`catch` on the fan-out).

### 2. Customer orders
1. Drop page calls `OrderPanel` → `startCheckoutAction`.
2. `reserve_listing(listing_id, quantity)` runs in Postgres as the customer: row lock on the listing, window and stock checks, fee and commission computed from `platform_settings`, quantity decremented, order inserted as `pending_payment` with a 31-minute expiry, pickup code generated server-side.
3. The action creates a Stripe Checkout Session (30 minutes, idempotency key = order id), with `application_fee_amount = commission + service fee` and `transfer_data.destination = restaurant's Connect account`.
4. The session id is written to the order using the service role, then the customer is redirected to Stripe.
5. Stripe webhook `checkout.session.completed` → `mark_order_paid` (idempotent) → order is `paid` and the pickup code appears in "My orders".
6. `checkout.session.expired` → `release_order` returns the stock.
7. The expiry sweep (`expire_stale`) releases any reservation whose 31-minute hold has run out, and closes listings past their last order time. No schedule is configured yet. Run it from the admin console, or wire `/api/cron/expire-listings` to an external scheduler.

### 3. Pickup
Customer shows the six-digit code. Restaurant enters it on the dashboard → `complete_pickup(restaurant_id, code)` checks that the caller owns the restaurant and that the order is `paid`, then sets `picked_up`.

### 4. Restaurant onboarding and payouts
Sign up as restaurant → onboarding form → admin approves → "Set up payouts" creates a Stripe Express account and redirects to Stripe's hosted onboarding. `account.updated` webhooks set `stripe_charges_enabled`. Only approved restaurants with charges enabled can publish paid drops (enforced in SQL in `reserve_listing`).

## Trust boundaries

- **Browser**: untrusted. Holds only the anon key and user session cookie.
- **Server actions / route handlers**: trusted for logic, but every input is validated (zod) and every write is authorized.
- **Postgres**: source of truth for money and stock. Prices and fees are computed in SQL, never taken from the client.
- **Service role**: used only in server code, after an explicit authorization check, never imported into client components (`server-only` package enforces this at build time).

## Scaling notes

- Feed queries use `(status, order_closes_at)` and `(city, status)` indexes.
- Push fan-out is in-request today. At large subscriber counts, move it to a queue: a Supabase Database Webhook on `listings` insert calling an Edge Function, or `pg_net` plus a worker.
- Stock locking uses row locks on individual listings. This is correct at high concurrency but hot drops from one restaurant serialise on that row, which is acceptable for this workload.
- Add Supabase connection pooling (Supavisor, transaction mode) for serverless traffic.
- Add a CDN in front of the listing image bucket and resize images on upload (Supabase image transformations) for mobile speed.

## Deployment checklist

1. Create a Supabase project. Run `supabase/migrations/0001_init.sql`, then `0002_performance.sql` (or `supabase db push`).
2. Create a Stripe account, enable Connect (Express), and add the webhook endpoint `https://<site>/api/webhooks/stripe` for events: `checkout.session.completed`, `checkout.session.expired`, `account.updated`.
3. Generate VAPID keys (`npx web-push generate-vapid-keys`).
4. Set environment variables in the host (see `docs/05-environment-variables.md`).
5. Set the first admin: `update public.profiles set role = 'admin' where id = '<auth user id>';` (run once in the SQL editor; admin can never be self-assigned through the app).
6. Deploy. If you set `CRON_SECRET` and call `/api/cron/expire-listings`, verify it returns 401 without the bearer token and 200 with it.
7. Run a test purchase with Stripe test cards, then the pickup flow end to end.
