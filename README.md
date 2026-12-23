# Surplate

**Great food, after hours.** A marketplace where restaurants list surplus food in timed order windows, and customers reserve it at up to 80% off.

- Stack: Next.js 16 · React 19 · Tailwind 4 · Motion · Supabase (Postgres, Auth, Storage, RLS) · Stripe Checkout + Connect · Web Push
- Docs: [`docs/`](docs) (research, architecture, database, security, environment variables, performance)
- Brand: [`brand/BRAND-GUIDELINES.md`](brand/BRAND-GUIDELINES.md) and [`brand/brand-book.html`](brand/brand-book.html)

## Quick start (demo mode, no accounts needed)

```bash
npm install
cp .env.example .env.local   # then set NEXT_PUBLIC_DEMO_MODE=true
npm run dev                  # http://localhost:3000
```

Demo mode shows sample drops so you can review the design. Ordering is disabled in demo mode.

## Full setup

1. **Supabase.** Create a project. Run `supabase/migrations/0001_init.sql`, then `0002_performance.sql`, in the SQL editor (or `supabase db push`).
2. **Stripe.** Enable Connect (Express). Add the webhook `…/api/webhooks/stripe` with `checkout.session.completed`, `checkout.session.expired` and `account.updated`.
3. **VAPID keys.** `npx web-push generate-vapid-keys`.
4. **Environment.** Fill `.env.local` (or your host's settings) using [`docs/05-environment-variables.md`](docs/05-environment-variables.md).
5. **First admin.** After signing up once, run in the SQL editor:
   ```sql
   update public.profiles set role = 'admin' where id = '<your auth user id>';
   ```
6. **Run.** `npm run dev`. Sign up as a restaurant, complete onboarding, approve it as admin, connect payouts (Stripe test mode), publish a drop, then order as a customer with a Stripe test card (`4242 4242 4242 4242`).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (type-checks and compiles all routes) |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |

## Deploy

Vercel works out of the box. There is no cron schedule configured. Abandoned checkouts release their stock through the Stripe expiry webhook, and admins can release everything else from the admin console. To automate the sweep later, call `GET /api/cron/expire-listings` with `Authorization: Bearer $CRON_SECRET` from any scheduler (a paid Vercel cron, Supabase `pg_cron`, or an external service).

## Before going live

Read [`docs/04-security.md`](docs/04-security.md) ("Known gaps") and [`docs/01-research-and-product.md`](docs/01-research-and-product.md) ("Compliance"). Replace placeholder refund, food-safety and terms copy with approved policies, and complete trademark clearance for the name.

## Licence

Proprietary. All rights reserved. Add your licence before publishing the repository.
