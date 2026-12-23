import Link from "next/link";
import { AccountMenu } from "./AccountMenu";

// Static header: no server-side session read, so it does not force per-request rendering.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50">
      <div className="mx-3 mt-3 flex max-w-6xl items-center justify-between gap-4 rounded-full border border-ink/10 bg-cream/80 px-4 py-2.5 shadow-[0_10px_30px_-18px_rgb(23_20_42/0.4)] backdrop-blur-xl sm:mx-auto sm:px-5">
        <Link href="/" aria-label="Surplate home" className="flex items-center">
          <img src="/brand/logo-horizontal.svg" alt="Surplate" width={160} height={40} className="h-8 w-auto" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium md:flex">
          <Link href="/deals" className="transition hover:text-ember">Browse deals</Link>
          <Link href="/#how" className="transition hover:text-ember">How it works</Link>
          <Link href="/restaurant" className="transition hover:text-ember">For restaurants</Link>
        </nav>

        <AccountMenu />
      </div>
    </header>
  );
}
