"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { signOutAction } from "@/actions/auth";
import { createBrowserSupabase } from "@/lib/supabase/browser";

type Role = "customer" | "restaurant" | "admin";
type State = { ready: boolean; role: Role | null };

/**
 * Session-aware header actions. Runs in the browser so the header does not force every page
 * to render per request. Public pages stay cacheable, and the account state fills in right after load.
 */
export function AccountMenu() {
  const [state, setState] = useState<State>({ ready: false, role: null });

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setState({ ready: true, role: null });
      return;
    }
    const supabase = createBrowserSupabase();
    let active = true;

    const load = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          if (active) setState({ ready: true, role: null });
          return;
        }
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
        if (active) setState({ ready: true, role: ((profile?.role as Role) ?? "customer") });
      } catch {
        // Network failure: show signed-out actions instead of a loading placeholder that never resolves.
        if (active) setState({ ready: true, role: null });
      }
    };

    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      load();
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!state.ready) {
    // Reserve the space so the header does not shift when the state arrives.
    return <div aria-hidden="true" className="h-9 w-40 animate-pulse rounded-full bg-ink/10" />;
  }

  if (!state.role) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/auth/login" className="btn btn-ghost btn-sm">Sign in</Link>
        <Link href="/auth/signup" className="btn btn-primary btn-sm">Get started</Link>
      </div>
    );
  }

  const dashboardHref = state.role === "restaurant" ? "/restaurant" : state.role === "admin" ? "/admin" : "/account";
  const dashboardLabel = state.role === "restaurant" ? "Dashboard" : state.role === "admin" ? "Admin" : "My orders";

  return (
    <div className="flex items-center gap-2">
      <Link href={dashboardHref} className="btn btn-ghost btn-sm">{dashboardLabel}</Link>
      <form action={signOutAction}>
        <button type="submit" className="btn btn-ink btn-sm">Sign out</button>
      </form>
    </div>
  );
}
