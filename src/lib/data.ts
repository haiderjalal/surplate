import "server-only";
import { cache } from "react";
import { createPublicClient } from "./supabase/public";
import { demoListings } from "./demo";
import { isDemoMode, isSupabaseConfigured } from "./env";
import type { Listing } from "@/types";

export type FeedFilters = { city?: string; q?: string };
export type FeedPage = { listings: Listing[]; hasMore: boolean; page: number; demo: boolean };

export const PAGE_SIZE = 12;

// Only the columns the UI renders. No select("*"), so payloads stay small.
const LISTING_COLUMNS =
  "id, restaurant_id, title, description, image_path, dietary_tags, quantity_total, quantity_left, " +
  "original_price_cents, sale_price_cents, order_opens_at, order_closes_at, pickup_start, pickup_end, status, " +
  "restaurants!inner(id, name, city, cuisine)";

/** One page of live listings whose order window is still open. Falls back to demo data when configured. */
export async function getFeed(filters: FeedFilters = {}, page = 1): Promise<FeedPage> {
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;

  if (!isSupabaseConfigured()) {
    return paginateDemo(filters, safePage);
  }

  const supabase = createPublicClient();
  const from = (safePage - 1) * PAGE_SIZE;
  // Fetch one extra row to learn whether a next page exists, without a separate count query.
  let query = supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("status", "live")
    .gt("order_closes_at", new Date().toISOString())
    .order("order_closes_at", { ascending: true })
    .order("id", { ascending: true })
    .range(from, from + PAGE_SIZE);

  if (filters.city) query = query.eq("restaurants.city", filters.city);
  if (filters.q) {
    // Strip characters that have meaning in PostgREST filter syntax before using in ilike.
    const safe = filters.q.replace(/[%_,()*\\]/g, " ").trim().slice(0, 80);
    if (safe) query = query.ilike("title", `%${safe}%`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("getFeed failed", error.message);
    if (isDemoMode()) return paginateDemo(filters, safePage);
    return { listings: [], hasMore: false, page: safePage, demo: false };
  }

  if ((!data || data.length === 0) && isDemoMode() && safePage === 1) {
    return paginateDemo(filters, safePage);
  }

  const rows = (data as unknown as Listing[]) ?? [];
  return {
    listings: rows.slice(0, PAGE_SIZE),
    hasMore: rows.length > PAGE_SIZE,
    page: safePage,
    demo: false,
  };
}

/** Deduplicated per request: generateMetadata() and the page share one query. */
export const getListing = cache(async (id: string): Promise<{ listing: Listing | null; demo: boolean }> => {
  if (!isSupabaseConfigured()) {
    return { listing: demoListings().find((l) => l.id === id) ?? null, demo: true };
  }
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if ((error || !data) && isDemoMode()) {
    return { listing: demoListings().find((l) => l.id === id) ?? null, demo: true };
  }
  return { listing: (data as unknown as Listing) ?? null, demo: false };
});

function paginateDemo(filters: FeedFilters, page: number): FeedPage {
  const all = filterDemo(demoListings(), filters);
  const from = (page - 1) * PAGE_SIZE;
  return {
    listings: all.slice(from, from + PAGE_SIZE),
    hasMore: all.length > from + PAGE_SIZE,
    page,
    demo: true,
  };
}

function filterDemo(list: Listing[], f: FeedFilters): Listing[] {
  return list.filter((l) => {
    if (f.city && l.restaurants?.city !== f.city) return false;
    if (f.q && !l.title.toLowerCase().includes(f.q.toLowerCase())) return false;
    return true;
  });
}
