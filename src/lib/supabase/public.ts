import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requiredEnv } from "../env";

let cached: SupabaseClient | null = null;

/**
 * Cookie-free anon client for PUBLIC reads only (live listings, approved restaurants).
 * Because it never reads request cookies, pages that use it can be statically generated and cached at the CDN.
 * RLS still applies: this client can read only what anonymous visitors may read.
 */
export function createPublicClient(): SupabaseClient {
  if (cached) return cached;
  cached = createClient(requiredEnv("NEXT_PUBLIC_SUPABASE_URL"), requiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cached;
}
