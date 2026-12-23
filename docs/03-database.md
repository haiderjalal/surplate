# 03 · Database

Full definition: `supabase/migrations/0001_init.sql`. All money is integer cents. All times are `timestamptz`.

## Entity relationship

```mermaid
erDiagram
    auth_users ||--|| profiles : "trigger creates"
    profiles ||--o| restaurants : "owns (owner_id unique)"
    restaurants ||--o{ listings : "publishes"
    profiles ||--o{ orders : "places"
    listings ||--o{ orders : "reserved by"
    restaurants ||--o{ orders : "fulfils"
    profiles ||--o{ push_subscriptions : "subscribes"
    platform_settings {
        smallint id PK
        int commission_bps
        int customer_fee_bps
    }
    restaurants {
        uuid id PK
        uuid owner_id UK
        text slug UK
        text city
        enum status
        text stripe_account_id
        bool stripe_charges_enabled
    }
    listings {
        uuid id PK
        uuid restaurant_id FK
        text image_path
        int quantity_total
        int quantity_left
        int original_price_cents
        int sale_price_cents
        timestamptz order_opens_at
        timestamptz order_closes_at
        timestamptz pickup_start
        timestamptz pickup_end
        enum status
    }
    orders {
        uuid id PK
        uuid customer_id FK
        uuid listing_id FK
        uuid restaurant_id FK
        int quantity
        int subtotal_cents
        int customer_fee_cents
        int total_cents
        int commission_cents
        int restaurant_payout_cents
        char pickup_code
        enum status
        text stripe_checkout_session_id UK
        timestamptz expires_at
    }
    push_subscriptions {
        uuid id PK
        uuid profile_id FK
        text endpoint UK
        text city
    }
```

## Tables

| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `profiles` | Role and display name, one per auth user | Own row; admin reads all | Own `full_name` only. Role is set by trigger or admin SQL |
| `platform_settings` | Commission and service fee (single row) | Nobody via API (service role) | Admin server action |
| `restaurants` | Partner venue, approval status, Stripe account | Public sees approved rows (no Stripe account id) | Owner: name, cuisine, address, city, description. Status and Stripe fields: server only |
| `listings` | A product drop: photo, quantity, price, windows | Public sees live and sold-out drops of approved restaurants | Owner inserts (approved restaurant only) and edits text fields. Cancel via `cancel_listing()` |
| `orders` | Reservation and payment state, with snapshots of title, restaurant, pickup window | Customer and the restaurant that fulfils | Functions only (`reserve_listing`, `mark_order_paid`, `release_order`, `complete_pickup`) |
| `push_subscriptions` | Browser push endpoints and city preference | Owner | Owner |

## Invariants enforced in the database

- `quantity_left` between 0 and `quantity_total`.
- `sale_price_cents` is between 20% and 90% of `original_price_cents` (10–80% off).
- `order_closes_at > order_opens_at`; `pickup_end > pickup_start`; `pickup_start >= order_opens_at`.
- At most one paid order per restaurant per pickup code (partial unique index).
- At most one restaurant per owner.
- Stripe session id is unique.
- Order monetary split is computed in `reserve_listing` from `platform_settings`, so amounts can't be set by the client.

## Functions

| Function | Caller | Behaviour |
|---|---|---|
| `reserve_listing(listing_id, quantity)` | Authenticated customer | Locks listing row, checks status/window/stock/restaurant approval, decrements stock, computes fees, inserts `pending_payment` order. Returns the order |
| `mark_order_paid(session_id, payment_intent)` | Service role (Stripe webhook) | Idempotent `pending_payment → paid` |
| `release_order(order_id, status)` | Service role | Returns stock for an unpaid order and sets `expired` or `cancelled` |
| `expire_stale(now)` | Service role (admin action or external scheduler) | Releases expired holds, marks past-window listings `expired` |
| `complete_pickup(restaurant_id, code)` | Authenticated restaurant owner | Verifies ownership, marks the matching paid order `picked_up` |
| `cancel_listing(listing_id)` | Authenticated restaurant owner | Sets a live or sold-out listing to `cancelled` |
| `is_admin()` | Used by RLS and admin checks | True if the caller's profile role is `admin` |
| `handle_new_user()` | Trigger on `auth.users` insert | Creates profile; role limited to `customer` or `restaurant` |

Functions that change money or stock revoke execution from `anon` and `public` and are granted only where needed.

## Row Level Security

RLS is enabled on every table. The migration starts from `revoke all ... from anon, authenticated`, then grants only the columns each role needs. Example: `stripe_account_id` has no client grant at all, so it cannot be read or written through the API.

## Storage

Bucket `listing-images`: public read, 5 MB limit, JPEG/PNG/WebP only. Writes allowed only into `<restaurant_id>/` when the caller owns that restaurant.
