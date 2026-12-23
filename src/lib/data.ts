import "server-only";
import { createClient } from "./supabase/server";
import { demoListings } from "./demo";
import { isDemoMode, isSupabaseConfigured } from "./env";
import type { Listing } from "@/types";

export type FeedFilters = { city?: string; q?: string };

/** Live listings whose order window is still open. Falls back to demo data when configured to. */
export async function getFeed(filters: FeedFilters = {}): Promise<{ listings: Listing[]; demo: boolean }> {
  if (!isSupabaseConfigured()) {
    return { listings: filterDemo(demoListings(), filters), demo: true };
  }

  const supabase = await createClient();
  let query = supabase
    .from("listings")
    .select("*, restaurants!inner(id, name, city, cuisine)")
    .eq("status", "live")
    .gt("order_closes_at", new Date().toISOString())
    .order("order_closes_at", { ascending: true })
    .limit(120);

  if (filters.city) query = query.eq("restaurants.city", filters.city);
  if (filters.q) {
    // Strip characters that have meaning in PostgREST filter syntax before using in ilike.
    const safe = filters.q.replace(/[%_,()*\\]/g, " ").trim().slice(0, 80);
    if (safe) query = query.ilike("title", `%${safe}%`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("getFeed failed", error.message);
    if (isDemoMode()) return { listings: filterDemo(demoListings(), filters), demo: true };
    return { listings: [], demo: false };
  }

  if ((!data || data.length === 0) && isDemoMode()) {
    return { listings: filterDemo(demoListings(), filters), demo: true };
  }
  return { listings: (data as unknown as Listing[]) ?? [], demo: false };
}

export async function getListing(id: string): Promise<{ listing: Listing | null; demo: boolean }> {
  if (!isSupabaseConfigured()) {
    return { listing: demoListings().find((l) => l.id === id) ?? null, demo: true };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select("*, restaurants!inner(id, name, city, cuisine)")
    .eq("id", id)
    .maybeSingle();
  if ((error || !data) && isDemoMode()) {
    return { listing: demoListings().find((l) => l.id === id) ?? null, demo: true };
  }
  return { listing: (data as unknown as Listing) ?? null, demo: false };
}

function filterDemo(list: Listing[], f: FeedFilters): Listing[] {
  return list.filter((l) => {
    if (f.city && l.restaurants?.city !== f.city) return false;
    if (f.q && !l.title.toLowerCase().includes(f.q.toLowerCase())) return false;
    return true;
  });
}
