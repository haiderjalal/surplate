"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { Listing } from "@/types";
import { ListingArt } from "./PlaceholderArt";
import { Countdown } from "./Countdown";
import { discountPercent, formatCents } from "@/lib/money";

const headline = ["Great", "food,", "after", "hours."];

export function Hero({ featured }: { featured: Listing[] }) {
  const reduce = useReducedMotion();
  const cards = featured.slice(0, 3);

  return (
    <section className="surface-dusk noise relative isolate mx-3 overflow-hidden rounded-[40px] text-cream sm:mx-6">
      {/* Ambient glow blobs */}
      <motion.div
        aria-hidden="true"
        className="absolute -left-24 top-10 -z-10 h-80 w-80 rounded-full bg-ember/30 blur-3xl animate-blob"
      />
      <motion.div
        aria-hidden="true"
        className="absolute -right-16 bottom-0 -z-10 h-96 w-96 rounded-full bg-saffron/20 blur-3xl animate-blob"
        style={{ animationDelay: "-6s" }}
      />

      <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-20 md:grid-cols-[1.1fr_0.9fr] md:pt-28">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium ring-1 ring-white/15 backdrop-blur"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-saffron opacity-75 animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-saffron" />
            </span>
            Order tonight&apos;s surplus, 9 PM to noon
          </motion.div>

          <h1 className="mt-6 text-[clamp(3.2rem,8vw,6.4rem)] font-extrabold leading-[0.92] tracking-[-0.045em]">
            {headline.map((word, i) => (
              <motion.span
                key={word + i}
                className={`mr-[0.22em] inline-block ${i === 3 ? "text-sunset" : ""}`}
                initial={reduce ? false : { opacity: 0, y: 40, rotate: -4 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ delay: 0.15 + i * 0.09, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.7 }}
            className="mt-6 max-w-lg text-lg leading-relaxed text-cream/80"
          >
            Local restaurants list what they can&apos;t serve tomorrow at up to 80% off. Pick a window,
            reserve in seconds, and collect it with your code. Good food, no waste.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.7 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Link href="/deals" className="btn btn-primary">
              Browse tonight&apos;s deals
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/restaurant" className="btn btn-light">
              List my surplus
            </Link>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1, duration: 0.8 }}
            className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-cream/70"
          >
            <li>✓ Up to 80% off</li>
            <li>✓ Pickup codes, no cash</li>
            <li>✓ Alerts when new drops land</li>
          </motion.ul>
        </div>

        {/* Floating card stack */}
        <div className="relative mx-auto h-[420px] w-full max-w-md">
          {cards.map((l, i) => {
            const pct = discountPercent(l.original_price_cents, l.sale_price_cents);
            const positions = [
              "left-0 top-6 w-[78%] rotate-[-4deg]",
              "right-0 top-0 w-[70%] rotate-[5deg]",
              "left-[12%] bottom-0 w-[80%] rotate-[-1.5deg]",
            ];
            return (
              <motion.div
                key={l.id}
                className={`absolute ${positions[i]}`}
                style={{ ["--tilt" as string]: "0deg" }}
                initial={reduce ? false : { opacity: 0, y: 60, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.4 + i * 0.18, type: "spring", stiffness: 120, damping: 16 }}
              >
                <div className={i === 1 ? "animate-float-slow" : "animate-float"} style={{ animationDelay: `${i * -1.7}s` }}>
                  <div className="overflow-hidden rounded-[26px] bg-white p-3 text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[18px]">
                      <ListingArt id={l.id} imagePath={l.image_path} alt={l.title} priority={i === 0} sizes="260px" />
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-ember px-2.5 py-1 text-xs font-bold text-white shadow-glow">
                        −{pct}%
                      </span>
                    </div>
                    <div className="px-1.5 pb-1.5 pt-3">
                      <p className="truncate text-sm font-semibold">{l.title}</p>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-ember">{formatCents(l.sale_price_cents)}</span>
                        <span className="text-muted"><Countdown to={l.order_closes_at} prefix="" /></span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
