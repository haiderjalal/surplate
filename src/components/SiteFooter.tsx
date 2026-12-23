import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <img src="/brand/logo-horizontal-reverse.svg" alt="Surplate" className="h-9 w-auto" />
          <p className="mt-4 max-w-xs text-sm text-cream/70">
            Rescuing good food from closing time. Every order keeps a plate out of the bin.
          </p>
        </div>
        <FooterCol title="Customers" links={[["Browse deals", "/deals"], ["My orders", "/account"], ["Sign in", "/auth/login"]]} />
        <FooterCol title="Restaurants" links={[["List surplus", "/restaurant"], ["Partner signup", "/auth/signup?role=restaurant"], ["Dashboard", "/restaurant"]]} />
        <FooterCol title="Company" links={[["How it works", "/#how"], ["Food safety", "/#safety"], ["Contact", "mailto:hello@example.com"]]} />
      </div>
      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-6 text-xs text-cream/50 md:flex-row md:justify-between">
          <span>© {new Date().getFullYear()} Surplate. All rights reserved.</span>
          <span>Prices are shown before the service fee. Pickup codes are personal, do not share them.</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-saffron">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href} className="transition hover:text-white">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
