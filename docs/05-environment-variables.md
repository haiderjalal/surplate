# 05 · Environment variables

Copy `.env.example` to `.env.local` for development, and set the same keys in your hosting provider (Vercel → Project → Settings → Environment Variables) for production. Never commit real values.

Rule of thumb: anything starting with `NEXT_PUBLIC_` is shipped to every browser. Never put a secret there.

## Variables you must add yourself

| Variable | Type | Where to get it | Example format |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase → Project Settings → API → Project URL | `https://abcdefgh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase → Project Settings → API → anon / publishable key | `eyJ...` or `sb_publishable_...` |
| `SUPABASE_SERVICE_ROLE_KEY` | **SECRET** | Supabase → Project Settings → API → service_role key | `eyJ...` or `sb_secret_...` |
| `STRIPE_SECRET_KEY` | **SECRET** | Stripe Dashboard → Developers → API keys. Use `sk_test_` first | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | **SECRET** | Stripe → Developers → Webhooks → endpoint → Signing secret. Or `stripe listen --print-secret` locally | `whsec_...` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public | Generate once: `npx web-push generate-vapid-keys` | `B...` (URL-safe base64) |
| `VAPID_PRIVATE_KEY` | **SECRET** | Same command as above | URL-safe base64 |
| `VAPID_SUBJECT` | Config | A `mailto:` or `https:` contact you control | `mailto:support@yourdomain.com` |
| `CRON_SECRET` | **SECRET** (optional) | Only needed if an external scheduler calls `/api/cron/expire-listings`. Generate: `openssl rand -hex 32` | 64 hex characters |
| `NEXT_PUBLIC_SITE_URL` | Public | Your canonical URL, no trailing slash | `https://surplate.example` |

## Optional variables (with defaults)

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CURRENCY` | `usd` | ISO currency code for Stripe and display |
| `NEXT_PUBLIC_DEMO_MODE` | `false` | `true` shows sample drops when the database is empty or unreachable. **Set to `false` in production** |
| `STRIPE_CONNECT_COUNTRY` | `US` | Country for new Express connected accounts (must be a Stripe-supported country) |
| `PLATFORM_COMMISSION_BPS` | `1500` | Fallback commission, basis points (1500 = 15%). Live value is in the `platform_settings` table, editable by admins |
| `PLATFORM_CUSTOMER_FEE_BPS` | `500` | Fallback customer service fee, basis points (500 = 5%) |

## Stripe setup details

1. Enable Connect in the Stripe Dashboard and choose Express accounts.
2. Create a webhook endpoint at `<NEXT_PUBLIC_SITE_URL>/api/webhooks/stripe` with these events:
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `account.updated`
3. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
4. For local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe` prints a temporary `whsec_` value.

## VAPID setup details

```bash
npx web-push generate-vapid-keys
# Public Key  → NEXT_PUBLIC_VAPID_PUBLIC_KEY
# Private Key → VAPID_PRIVATE_KEY
```

Do not regenerate keys after launch. Existing subscriptions are bound to the public key and will stop working.

## Example `.env.local` (placeholders only)

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_CURRENCY=usd
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
STRIPE_CONNECT_COUNTRY=US
NEXT_PUBLIC_VAPID_PUBLIC_KEY=xxx
VAPID_PRIVATE_KEY=xxx
VAPID_SUBJECT=mailto:you@example.com
CRON_SECRET=xxx
```

## What must never reach the browser

`SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`. Each of these is read only in files marked `server-only` or in route handlers and server actions. If you ever see one in a client bundle, treat it as leaked and rotate it immediately.
