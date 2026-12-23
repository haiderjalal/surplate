import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { signOutAction } from "@/actions/auth";

export async function SiteHeader() {
  const viewer = isSupabaseConfigured() ? await getViewer() : null;

  const dashboardHref = viewer?.role === "restaurant" ? "/restaurant" : viewer?.role === "admin" ? "/admin" : "/account";

  return (
    <header className="sticky top-0 z-50">
      <div className="mx-3 mt-3 flex max-w-6xl items-center justify-between gap-4 rounded-full border border-ink/10 bg-cream/80 px-4 py-2.5 shadow-[0_10px_30px_-18px_rgb(23_20_42/0.4)] backdrop-blur-xl sm:mx-auto sm:px-5">
        <Link href="/" aria-label="Surplate home" className="flex items-center">
          <img src="/brand/logo-horizontal.svg" alt="Surplate" className="h-8 w-auto" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium md:flex">
          <Link href="/deals" className="transition hover:text-ember">Browse deals</Link>
          <Link href="/#how" className="transition hover:text-ember">How it works</Link>
          <Link href="/restaurant" className="transition hover:text-ember">For restaurants</Link>
        </nav>

        <div className="flex items-center gap-2">
          {viewer ? (
            <>
              <Link href={dashboardHref} className="btn btn-ghost btn-sm">
                {viewer.role === "restaurant" ? "Dashboard" : viewer.role === "admin" ? "Admin" : "My orders"}
              </Link>
              <form action={signOutAction}>
                <button type="submit" className="btn btn-ink btn-sm">Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="btn btn-ghost btn-sm">Sign in</Link>
              <Link href="/auth/signup" className="btn btn-primary btn-sm">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
