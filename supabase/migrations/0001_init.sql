-- =====================================================================
-- Surplate · initial schema
-- Run with: supabase db push   (or paste into the SQL editor, in order)
-- Principles:...
--   * RLS is ON for every table. Clients get only what a policy grants.
--   * Money is stored in integer cents. Prices and fees are computed in SQL, never trusted from the client.
--   * Stock and order state change only through SECURITY DEFINER functions with explicit checks.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Enums ---------------------------------------------------
create type public.user_role         as enum ('customer', 'restaurant', 'admin');
create type public.restaurant_status as enum ('pending', 'approved', 'suspended');
create type public.listing_status    as enum ('live', 'sold_out', 'expired', 'cancelled');
create type public.order_status      as enum ('pending_payment', 'paid', 'picked_up', 'cancelled', 'expired');

-- ---------- Tables --------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'customer',
  full_name   text check (char_length(full_name) between 1 and 120),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.platform_settings (
  id                 smallint primary key default 1 check (id = 1),
  commission_bps     int not null default 1500 check (commission_bps between 0 and 3000),
  customer_fee_bps   int not null default 500  check (customer_fee_bps between 0 and 1000),
  updated_at         timestamptz not null default now()
);
insert into public.platform_settings (id) values (1);

create table public.restaurants (
  id                      uuid primary key default gen_random_uuid(),
  owner_id                uuid not null unique references public.profiles (id) on delete cascade,
  name                    text not null check (char_length(name) between 2 and 120),
  slug                    text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  description             text check (char_length(description) <= 1000),
  cuisine                 text check (char_length(cuisine) <= 60),
  address                 text not null check (char_length(address) between 5 and 200),
  city                    text not null check (char_length(city) between 2 and 80),
  status                  public.restaurant_status not null default 'pending',
  stripe_account_id       text unique,          -- server-only column (no client grant)
  stripe_charges_enabled  boolean not null default false,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index restaurants_city_status_idx on public.restaurants (city, status);

create table public.listings (
  id                     uuid primary key default gen_random_uuid(),
  restaurant_id          uuid not null references public.restaurants (id) on delete cascade,
  title                  text not null check (char_length(title) between 2 and 140),
  description            text check (char_length(description) <= 1000),
  image_path             text,                  -- object path in the 'listing-images' bucket
  dietary_tags           text[] not null default '{}' check (cardinality(dietary_tags) <= 10),
  quantity_total         int not null check (quantity_total between 1 and 500),
  quantity_left          int not null check (quantity_left >= 0),
  original_price_cents   int not null check (original_price_cents between 100 and 1000000),
  sale_price_cents       int not null check (sale_price_cents >= 0),
  order_opens_at        timestamptz not null,  -- e.g. 21:00 "customers can start ordering"
  order_closes_at       timestamptz not null,  -- e.g. 00:00 "last order time"
  pickup_start          timestamptz not null,
  pickup_end            timestamptz not null,
  status                public.listing_status not null default 'live',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint listing_quantity_valid check (quantity_left <= quantity_total),
  constraint listing_price_below_original check (sale_price_cents < original_price_cents),
  -- discount between 10% and 80% off: sale must be 20%..90% of original
  constraint listing_discount_range check (sale_price_cents * 10 between original_price_cents * 2 and original_price_cents * 9),
  constraint listing_order_window check (order_closes_at > order_opens_at),
  constraint listing_pickup_window check (pickup_end > pickup_start and pickup_start >= order_opens_at)
);
create index listings_feed_idx on public.listings (status, order_closes_at);
create index listings_restaurant_idx on public.listings (restaurant_id);

create table public.orders (
  id                        uuid primary key default gen_random_uuid(),
  customer_id               uuid not null references public.profiles (id) on delete restrict,
  listing_id                uuid not null references public.listings (id) on delete restrict,
  restaurant_id             uuid not null references public.restaurants (id) on delete restrict,
  -- Snapshots taken at reservation time, so order history never depends on later edits or joins.
  listing_title             text not null,
  restaurant_name           text not null,
  pickup_start              timestamptz not null,
  pickup_end                timestamptz not null,
  quantity                  int not null check (quantity between 1 and 10),
  unit_price_cents          int not null check (unit_price_cents >= 0),
  subtotal_cents           int not null check (subtotal_cents >= 0),
  customer_fee_cents        int not null check (customer_fee_cents >= 0),
  total_cents               int not null check (total_cents >= 0),
  commission_cents          int not null check (commission_cents >= 0),
  restaurant_payout_cents   int not null check (restaurant_payout_cents >= 0),
  pickup_code               char(6) not null,
  status                    public.order_status not null default 'pending_payment',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id  text,
  expires_at                timestamptz not null,
  paid_at                   timestamptz,
  picked_up_at              timestamptz,
  created_at                timestamptz not null default now()
);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_restaurant_idx on public.orders (restaurant_id, created_at desc);
create index orders_pending_expiry_idx on public.orders (expires_at) where status = 'pending_payment';
create unique index orders_active_pickup_code_idx on public.orders (restaurant_id, pickup_code) where status = 'paid';

create table public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  endpoint     text not null unique check (endpoint ~ '^https://'),
  p256dh       text not null check (char_length(p256dh) <= 200),
  auth_key     text not null check (char_length(auth_key) <= 100),
  city         text check (char_length(city) <= 80),     -- null = all cities
  created_at   timestamptz not null default now()
);
create index push_subscriptions_city_idx on public.push_subscriptions (city);

-- ---------- Helpers -------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

-- Users may choose customer or restaurant at signup. Admin is never self-assignable.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  v_role := case when new.raw_user_meta_data ->> 'role' = 'restaurant'
                 then 'restaurant'::public.user_role
                 else 'customer'::public.user_role end;
  insert into public.profiles (id, role, full_name)
  values (new.id, v_role, nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Reservation (atomic stock + price + fee calculation) -----
create or replace function public.reserve_listing(p_listing_id uuid, p_quantity int)
returns public.orders
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_listing    public.listings;
  v_restaurant public.restaurants;
  v_settings   public.platform_settings;
  v_subtotal   int;
  v_fee        int;
  v_commission int;
  v_order      public.orders;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 10 then
    raise exception 'invalid_quantity';
  end if;

  -- Row lock prevents two customers from taking the last item.
  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then raise exception 'listing_not_found'; end if;

  select * into v_restaurant from public.restaurants where id = v_listing.restaurant_id;
  if v_restaurant.status <> 'approved' or not v_restaurant.stripe_charges_enabled then
    raise exception 'restaurant_not_accepting_orders';
  end if;
  if v_listing.status <> 'live' then raise exception 'listing_not_live'; end if;
  if now() < v_listing.order_opens_at or now() >= v_listing.order_closes_at then
    raise exception 'outside_order_window';
  end if;
  if v_listing.quantity_left < p_quantity then raise exception 'insufficient_stock'; end if;

  select * into v_settings from public.platform_settings where id = 1;

  v_subtotal   := v_listing.sale_price_cents * p_quantity;
  v_fee        := round(v_subtotal * v_settings.customer_fee_bps / 10000.0)::int;
  v_commission := round(v_subtotal * v_settings.commission_bps / 10000.0)::int;

  update public.listings
     set quantity_left = quantity_left - p_quantity,
         status = case when quantity_left - p_quantity = 0 then 'sold_out'::public.listing_status else status end,
         updated_at = now()
   where id = p_listing_id;

  insert into public.orders (
    customer_id, listing_id, restaurant_id, listing_title, restaurant_name, pickup_start, pickup_end,
    quantity, unit_price_cents, subtotal_cents, customer_fee_cents, total_cents,
    commission_cents, restaurant_payout_cents,
    pickup_code, status, expires_at
  ) values (
    v_uid, v_listing.id, v_listing.restaurant_id, v_listing.title, v_restaurant.name,
    v_listing.pickup_start, v_listing.pickup_end,
    p_quantity, v_listing.sale_price_cents, v_subtotal, v_fee, v_subtotal + v_fee,
    v_commission, v_subtotal - v_commission,
    lpad(((('x' || encode(extensions.gen_random_bytes(3), 'hex'))::bit(24)::int) % 1000000)::text, 6, '0'),
    'pending_payment', now() + interval '31 minutes'
  )
  returning * into v_order;

  return v_order;
end;
$$;

-- Releases stock held by an unpaid order. Callable only by the service role (webhooks, cron).
create or replace function public.release_order(p_order_id uuid, p_status public.order_status)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.status <> 'pending_payment' then return; end if;

  update public.orders set status = p_status where id = p_order_id;
  update public.listings
     set quantity_left = quantity_left + v_order.quantity,
         status = case when status = 'sold_out' then 'live'::public.listing_status else status end,
         updated_at = now()
   where id = v_order.listing_id;
end;
$$;

-- Marks a paid order. Idempotent. Called only by the verified Stripe webhook.
create or replace function public.mark_order_paid(p_session_id text, p_payment_intent text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.orders
     set status = 'paid',
         paid_at = now(),
         stripe_payment_intent_id = p_payment_intent
   where stripe_checkout_session_id = p_session_id
     and status = 'pending_payment';
end;
$$;

-- Expires abandoned reservations and closed listings. Called by the cron route (service role).
create or replace function public.expire_stale(p_now timestamptz default now())
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_count int := 0;
begin
  for r in select id from public.orders where status = 'pending_payment' and expires_at < p_now loop
    perform public.release_order(r.id, 'expired');
    v_count := v_count + 1;
  end loop;

  update public.listings
     set status = 'expired', updated_at = now()
   where status in ('live', 'sold_out') and order_closes_at <= p_now;

  return v_count;
end;
$$;

-- Restaurant staff confirms a customer's pickup code. Verifies ownership inside the function.
create or replace function public.complete_pickup(p_restaurant_id uuid, p_code text)
returns public.orders
language plpgsql security definer set search_path = ''
as $$
declare
  v_order public.orders;
begin
  if not exists (
    select 1 from public.restaurants r where r.id = p_restaurant_id and r.owner_id = auth.uid()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then raise exception 'invalid_code'; end if;

  update public.orders
     set status = 'picked_up', picked_up_at = now()
   where restaurant_id = p_restaurant_id and pickup_code = p_code and status = 'paid'
  returning * into v_order;

  if not found then raise exception 'code_not_found'; end if;
  return v_order;
end;
$$;

-- Owner closes a listing early. Stock is not refunded here; paid orders stay valid.
create or replace function public.cancel_listing(p_listing_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.listings l
     set status = 'cancelled', updated_at = now()
   where l.id = p_listing_id
     and l.status in ('live', 'sold_out')
     and exists (select 1 from public.restaurants r where r.id = l.restaurant_id and r.owner_id = auth.uid());
  if not found then raise exception 'forbidden_or_not_cancellable' using errcode = '42501'; end if;
end;
$$;

-- Lock down function execution: nothing is callable by anon or PUBLIC by default.
revoke all on function public.reserve_listing(uuid, int)              from public, anon;
revoke all on function public.release_order(uuid, public.order_status) from public, anon, authenticated;
revoke all on function public.mark_order_paid(text, text)              from public, anon, authenticated;
revoke all on function public.expire_stale(timestamptz)                from public, anon, authenticated;
revoke all on function public.complete_pickup(uuid, text)              from public, anon;
revoke all on function public.cancel_listing(uuid)                     from public, anon;
revoke all on function public.is_admin()                               from public, anon;
grant execute on function public.reserve_listing(uuid, int)            to authenticated;
grant execute on function public.complete_pickup(uuid, text)           to authenticated;
grant execute on function public.cancel_listing(uuid)                  to authenticated;
grant execute on function public.is_admin()                            to authenticated;
grant execute on function public.release_order(uuid, public.order_status)  to service_role;
grant execute on function public.mark_order_paid(text, text)          to service_role;
grant execute on function public.expire_stale(timestamptz)             to service_role;

-- ---------- Row Level Security -------------------------------------
alter table public.profiles           enable row level security;
alter table public.platform_settings  enable row level security;
alter table public.restaurants        enable row level security;
alter table public.listings           enable row level security;
alter table public.orders             enable row level security;
alter table public.push_subscriptions enable row level security;

-- Start from zero for anon and authenticated, then grant column-by-column.
revoke all on all tables in schema public from anon, authenticated;

-- profiles: read/update own row. Role can never be changed by a client.
grant select on public.profiles to authenticated;
grant update (full_name, updated_at) on public.profiles to authenticated;
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = auth.uid());
create policy profiles_select_admin on public.profiles for select to authenticated
  using (public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- platform_settings: no client access. Read/written by the service role only.

-- restaurants: public sees approved rows; owners manage their own (no status or Stripe-id writes).
grant select (id, owner_id, name, slug, description, cuisine, address, city, status, stripe_charges_enabled, created_at, updated_at)
  on public.restaurants to anon, authenticated;
grant insert (owner_id, name, slug, description, cuisine, address, city) on public.restaurants to authenticated;
grant update (name, description, cuisine, address, city, updated_at) on public.restaurants to authenticated;

create policy restaurants_public_read on public.restaurants for select to anon, authenticated
  using (status = 'approved');
create policy restaurants_owner_read on public.restaurants for select to authenticated
  using (owner_id = auth.uid());
create policy restaurants_owner_insert on public.restaurants for insert to authenticated
  with check (owner_id = auth.uid());
create policy restaurants_owner_update on public.restaurants for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- listings: public sees live/sold-out listings of approved restaurants.
grant select on public.listings to anon, authenticated;
grant insert (restaurant_id, title, description, image_path, dietary_tags, quantity_total, quantity_left,
              original_price_cents, sale_price_cents, order_opens_at, order_closes_at, pickup_start, pickup_end)
  on public.listings to authenticated;
grant update (title, description, image_path, dietary_tags, updated_at) on public.listings to authenticated;

create policy listings_public_read on public.listings for select to anon, authenticated
  using (
    status in ('live', 'sold_out')
    and exists (select 1 from public.restaurants r where r.id = restaurant_id and r.status = 'approved')
  );
create policy listings_owner_read on public.listings for select to authenticated
  using (exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.uid()));
create policy listings_owner_insert on public.listings for insert to authenticated
  with check (
    exists (select 1 from public.restaurants r
             where r.id = restaurant_id and r.owner_id = auth.uid() and r.status = 'approved')
  );
create policy listings_owner_update on public.listings for update to authenticated
  using (exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.uid()))
  with check (exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.uid()));

-- orders: customers see their own; restaurant owners see orders for their restaurant. No direct writes.
grant select on public.orders to authenticated;
create policy orders_customer_read on public.orders for select to authenticated
  using (customer_id = auth.uid());
create policy orders_restaurant_read on public.orders for select to authenticated
  using (exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.uid()));

-- push_subscriptions: each user manages only their own subscriptions.
grant select, insert, update, delete on public.push_subscriptions to authenticated;
create policy push_owner_all on public.push_subscriptions for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Service role bypasses RLS (used only in server code, never shipped to the browser).
grant all on all tables in schema public to service_role;

-- ---------- Storage: listing photos --------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Objects are stored as "<restaurant_id>/<uuid>.<ext>". Only that restaurant's owner may write there.
create policy listing_images_owner_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and exists (
      select 1 from public.restaurants r
       where r.id::text = (storage.foldername(name))[1] and r.owner_id = auth.uid()
    )
  );
create policy listing_images_owner_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'listing-images'
    and exists (
      select 1 from public.restaurants r
       where r.id::text = (storage.foldername(name))[1] and r.owner_id = auth.uid()
    )
  );
