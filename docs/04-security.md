# 04 · Security

This document lists what is implemented, how to verify it, and what remains before a public launch.

## Implemented controls

| Area | Control | Where |
|---|---|---|
| Authorization | RLS enabled on all tables, default-deny | `0001_init.sql` |
| Privilege escalation | Users cannot change their own role; admin can't be self-assigned at signup | `handle_new_user()`, column grants on `profiles` |
| Money integrity | Prices, fees, commission computed in SQL; client sends only listing id and quantity | `reserve_listing()`, `checkoutSchema` |
| Overselling | Row lock (`FOR UPDATE`) on listing during reservation | `reserve_listing()` |
| Payment integrity | Stripe webhook signature verified against the raw body | `api/webhooks/stripe/route.ts` |
| Idempotency | Checkout idempotency key per order; `mark_order_paid` only moves `pending_payment` | `actions/orders.ts`, SQL |
| Abandoned holds | Stock released by Stripe expiry webhook; the sweep covers the rest when triggered | `release_order()`, `expire_stale()` |
| Connect exposure | `stripe_account_id` never granted to `anon` or `authenticated` | column grants |
| Service role | Used only server-side, `server-only` import guard, after explicit auth check | `lib/supabase/admin.ts`, admin actions |
| Input validation | zod schemas on every form and action, length and range limits in DB too | `lib/validation.ts`, table `check` constraints |
| Open redirect | `next` parameters accept only same-site relative paths | `safeNextPath()` |
| Enumeration | Same error for unknown email and wrong password | `actions/auth.ts` |
| Uploads | Type and size checked in code and in the bucket; write path tied to owner | action + storage policies |
| Pickup codes | Generated with `gen_random_bytes` (CSPRNG); visible only to the customer and the restaurant; verified by owner function | `reserve_listing()`, `complete_pickup()` |
| Cron endpoint | Bearer secret compared with `timingSafeEqual` | `api/cron/expire-listings/route.ts` |
| Sessions | Supabase SSR cookies; proxy refreshes session; `getUser()` (verified), not `getSession()` | `proxy.ts`, `lib/auth.ts` |
| Route guards | Proxy redirects anonymous users from `/account`, `/restaurant`, `/admin`; each page re-checks role | `proxy.ts`, `requireRole()` |
| Headers | CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy | `next.config.ts` |
| Errors | Webhook and cron responses do not echo internal details | route handlers |
| Dependencies | Versions pinned by caret ranges and lockfile | `package-lock.json` |
| Push | Subscription endpoints must be HTTPS and validated; dead endpoints pruned | `pushSubscriptionSchema`, `lib/push.ts` |

## Threat model (short form)

| Threat | Mitigation | Residual risk |
|---|---|---|
| Customer buys below price | Price read from DB inside the function; client has no price input | Low |
| Two customers buy the last item | Row lock + stock check in one transaction | Low |
| Forged Stripe webhook | Signature verification | Low, if the webhook secret stays private |
| Restaurant reads another restaurant's orders | RLS on `orders` by `restaurant_id` owner | Low |
| Customer reads another customer's pickup code | RLS on `orders` by `customer_id` | Low |
| Restaurant confirms pickup for another restaurant | `complete_pickup` checks ownership | Low |
| Service role key leaks | Server-only; rotate in Supabase if exposed | Medium: operational discipline |
| XSS via listing text | React escapes text; no `dangerouslySetInnerHTML`; CSP | Low |
| CSRF on server actions | Next.js server actions check origin; SameSite cookies | Low |
| Brute force on login | Supabase Auth rate limits | **Medium: add CAPTCHA (Turnstile) on signup and login before launch** |
| Fake restaurants | Manual admin approval; Stripe Connect KYC | Medium: add domain and phone verification |
| Scraping of listings | Public read of live listings only | Accepted |
| Malicious images | Type and size checks; no server-side image processing | **Medium: scan or re-encode uploads before public launch** |

## Known gaps before public launch (prioritised)

1. **Rate limiting.** Add Upstash Ratelimit or Vercel Firewall rules to login, signup, checkout and push subscribe.
2. **CAPTCHA** on signup and login (Cloudflare Turnstile).
3. **Strict CSP with nonces.** Current CSP allows `'unsafe-inline'` for scripts because Next.js inline bootstrap is used. Move to per-request nonces via `proxy.ts`.
4. **MFA for admin accounts** (Supabase MFA). Require it for `role = 'admin'`.
5. **Audit log.** Record admin actions (approvals, fee changes, suspensions) in an `audit_events` table.
6. **Image re-encoding.** Re-encode uploads to WebP server-side and strip EXIF location data.
7. **Dependency scanning.** Run `npm audit` in CI and enable Dependabot or Renovate.
8. **Backups and PITR.** Enable Supabase point-in-time recovery.
9. **Penetration test** and an RLS test suite (pgTAP) that proves each policy with two test users.
10. **Terms, privacy and refund policy** reviewed by counsel (see `01-research-and-product.md`).
11. **Stripe Radar** rules enabled; review high-value and high-velocity orders.
12. **Logging and alerting** on webhook failures and `expire_stale` errors (Sentry or equivalent). Do not log emails, codes or payment details.

## How to verify locally

```bash
# 1. Headers present
curl -sI http://localhost:3000 | grep -iE "content-security|strict-transport|x-frame"

# 2. Sweep endpoint requires secret (only if CRON_SECRET is set)
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/cron/expire-listings      # 401
curl -s -o /dev/null -w "%{http_code}\n" -H "authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/expire-listings  # 200

# 3. Webhook rejects unsigned requests
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/api/webhooks/stripe -d '{}'  # 400

# 4. Protected pages redirect when signed out
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3000/account  # 307 to /auth/login

# 5. Dependency audit
npm audit --omit=dev
```

For RLS, sign in as two users in the SQL editor with `set role authenticated; set request.jwt.claims = '{"sub":"<uuid>"}';` and confirm each can read only their own orders.
