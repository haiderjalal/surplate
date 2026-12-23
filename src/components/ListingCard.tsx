"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { Listing } from "@/types";
import { ListingArt } from "./PlaceholderArt";
import { Countdown } from "./Countdown";
import { discountPercent, formatCents, formatTimeRange } from "@/lib/money";

export function ListingCard({ listing, index = 0 }: { listing: Listing; index?: number }) {
  const reduce = useReducedMotion();
  const pct = discountPercent(listing.original_price_cents, listing.sale_price_cents);
  const soldOut = listing.quantity_left <= 0 || listing.status === "sold_out";
  const left = Math.max(0, listing.quantity_left);
  const fill = listing.quantity_total ? Math.round((left / listing.quantity_total) * 100) : 0;

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay: Math.min(index * 0.07, 0.4), duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduce ? undefined : { y: -8 }}
      className="group relative"
    >
      <Link
        href={`/deals/${listing.id}`}
        className="card flex h-full flex-col overflow-hidden transition-shadow duration-500 group-hover:shadow-[var(--shadow-lift)]"
        aria-label={`${listing.title} at ${listing.restaurants?.name ?? "restaurant"}, ${pct}% off`}
      >
        <div className="relative aspect-[5/4] overflow-hidden">
          <motion.div
            className="h-full w-full"
            whileHover={reduce ? undefined : { scale: 1.07 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <ListingArt id={listing.id} imagePath={listing.image_path} alt={listing.title} />
          </motion.div>

          <span className="absolute left-4 top-4 rounded-full bg-ember px-3 py-1.5 text-sm font-extrabold text-white shadow-glow">
            −{pct}%
          </span>

          {soldOut ? (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/60 backdrop-blur-[2px]">
              <span className="rounded-full bg-cream px-4 py-2 text-sm font-bold text-ink">Sold out</span>
            </div>
          ) : (
            <span className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink shadow">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {left} left
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-wider text-muted">
            <span className="truncate">{listing.restaurants?.name ?? "Restaurant"}</span>
            <span className="shrink-0">{listing.restaurants?.city}</span>
          </div>

          <h3 className="text-xl font-bold leading-tight tracking-tight">{listing.title}</h3>

          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-extrabold text-ember">{formatCents(listing.sale_price_cents)}</span>
            <span className="text-sm text-muted line-through">{formatCents(listing.original_price_cents)}</span>
          </div>

          <div className="mt-auto space-y-3 pt-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
              <motion.div
                className="bar-sunset relative h-full rounded-full"
                initial={{ width: 0 }}
                whileInView={{ width: `${fill}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, ease: "easeOut", delay: 0.2 }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{formatTimeRange(listing.pickup_start, listing.pickup_end)}</span>
              {!soldOut && <Countdown to={listing.order_closes_at} />}
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
