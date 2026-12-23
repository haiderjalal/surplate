import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Viewer = {
  userId: string;
  email: string | undefined;
  role: "customer" | "restaurant" | "admin";
  fullName: string | null;
};

/**
 * Returns the signed-in user and profile, or null. Uses getUser() (verified with Supabase), not getSession().
 * Wrapped in React cache(): layouts, pages and guards in the same request share one lookup.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();

  return {
    userId: user.id,
    email: user.email,
    role: (profile?.role as Viewer["role"]) ?? "customer",
    fullName: profile?.full_name ?? null,
  };
});

/** Page-level guard. Defense in depth: proxy redirects, then each page re-checks the role. */
export async function requireRole(roles: Viewer["role"][], nextPath: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  if (!roles.includes(viewer.role)) redirect("/");
  return viewer;
}
