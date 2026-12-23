-- =====================================================================
-- Surplate · performance migration (run after 0001_init.sql)
-- 1. Indexes for the queries the app actually runs (no unused indexes).
-- 2. expire_stale() rewritten as set-based SQL. The old version looped over orders one by one.
-- 3. Listing photos may also be uploaded as AVIF.
-- =====================================================================

-- Foreign-key lookups and dashboard filters.
create index if not exists orders_listing_idx on public.orders (listing_id);
create index if not exists orders_restaurant_status_idx on public.orders (restaurant_id, status);
create index if not exists listings_restaurant_created_idx on public.listings (restaurant_id, created_at desc);
create index if not exists push_subscriptions_profile_idx on public.push_subscriptions (profile_id);

-- Public feed: live listings ordered by close time (covered by listings_feed_idx, kept here for the city join path).
create index if not exists restaurants_approved_city_idx on public.restaurants (city) where status = 'approved';

-- Set-based expiry sweep: one UPDATE for expired orders, one for stock, one for closed listings.
create or replace function public.expire_stale(p_now timestamptz default now())
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_count int;
begin
  with expired as (
    update public.orders
       set status = 'expired'
     where status = 'pending_payment' and expires_at < p_now
    returning listing_id, quantity
  ),
  returned_stock as (
    select listing_id, sum(quantity)::int as qty
      from expired
     group by listing_id
  ),
  restocked as (
    update public.listings l
       set quantity_left = l.quantity_left + r.qty,
           status = case when l.status = 'sold_out' then 'live'::public.listing_status else l.status end,
           updated_at = now()
      from returned_stock r
     where l.id = r.listing_id
    returning l.id
  )
  select count(*)::int into v_count from expired;

  update public.listings
     set status = 'expired', updated_at = now()
   where status in ('live', 'sold_out') and order_closes_at <= p_now;

  return coalesce(v_count, 0);
end;
$$;

-- Keep execution locked down (CREATE OR REPLACE preserves grants, restated here for clarity).
revoke all on function public.expire_stale(timestamptz) from public, anon, authenticated;
grant execute on function public.expire_stale(timestamptz) to service_role;

-- Allow AVIF listing photos.
update storage.buckets
   set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
 where id = 'listing-images';
