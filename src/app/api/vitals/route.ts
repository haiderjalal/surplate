import { z } from "zod";

// Receives Core Web Vitals from WebVitals.tsx. Logs a structured line to the server log (visible in Vercel Logs,
// or forward it to your observability tool). No cookies, IP or user identifiers are stored by this route.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB"]),
  value: z.number().finite().min(0).max(120_000),
  rating: z.enum(["good", "needs-improvement", "poor"]),
  id: z.string().max(80),
  path: z.string().max(200).startsWith("/"),
  navigationType: z.string().max(40).nullable(),
  connection: z.string().max(20).nullable(),
});

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 2_000) return new Response(null, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });

  console.info(JSON.stringify({ type: "web-vital", ...parsed.data }));
  return new Response(null, { status: 204 });
}
