"use client";

import { useOptimistic } from "react";
import { cancelListingAction } from "@/actions/restaurant";
import { ListingArt } from "./PlaceholderArt";
import { discountPercent, formatCents, formatTimeRange } from "@/lib/money";
import type { ListingSummary } from "@/types";

type Status = ListingSummary["status"];

/**
 * One drop in the restaurant dashboard. Cancelling updates the chip and button immediately (optimistic),
 * and the server action confirms or reverts on the next render.
 */
export function ListingRow({ listing }: { listing: ListingSummary }) {
  const [status, setOptimisticStatus] = useOptimistic<Status, Status>(listing.status, (_current, next) => next);
  const pct = discountPercent(listing.original_price_cents, listing.sale_price_cents);
  const canCancel = status === "live" || status === "sold_out";

  return (
    <li className="card flex gap-5 p-4">
      <div className="h-24 w-28 shrink-0 overflow-hidden rounded-2xl">
        <ListingArt id={listing.id} imagePath={listing.image_path} alt={listing.title} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-lg font-bold">{listing.title}</h3>
          <StatusChip status={status} />
        </div>
        <p className="text-sm text-muted">
          <span className="font-semibold text-ember">{formatCents(listing.sale_price_cents)}</span> · −{pct}% · {listing.quantity_left}/{listing.quantity_total} left
        </p>
        <p className="text-xs text-muted">{formatTimeRange(listing.pickup_start, listing.pickup_end)}</p>
        {canCancel && (
          <form
            action={async (formData: FormData) => {
              setOptimisticStatus("cancelled");
              await cancelListingAction(formData);
            }}
            className="mt-auto"
          >
            <input type="hidden" name="listingId" value={listing.id} />
            <button type="submit" className="text-sm font-semibold text-ember-deep underline-offset-4 hover:underline">
              Cancel drop
            </button>
          </form>
        )}
      </div>
    </li>
  );
}

export function StatusChip({ status }: { status: Status }) {
  const map: Record<Status, [string, string]> = {
    live: ["Live", "bg-emerald-100 text-emerald-800"],
    sold_out: ["Sold out", "bg-ink/10 text-ink"],
    expired: ["Expired", "bg-ink/10 text-muted"],
    cancelled: ["Cancelled", "bg-ember/15 text-ember-deep"],
  };
  const [label, cls] = map[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{label}</span>;
}
