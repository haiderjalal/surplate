import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { requiredEnv } from "@/lib/env";

// Sweep endpoint: releases abandoned reservations and closes listings whose order window has ended.
// No schedule is configured. Call it from any external scheduler with the bearer secret, or use the admin button.
// Protected by a shared secret so the public cannot trigger it.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(header: string | null): boolean {
  const expected = Buffer.from(`Bearer ${requiredEnv("CRON_SECRET")}`);
  const given = Buffer.from(header ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { data, error } = await createAdminClient().rpc("expire_stale");
  if (error) {
    console.error("expire_stale failed", error.message);
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true, released: data ?? 0 });
}
