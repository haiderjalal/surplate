"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { startCheckoutAction } from "@/actions/orders";
import { formatCents, splitOrder } from "@/lib/money";
import { DEFAULT_FEES, LIMITS } from "@/lib/config";

type Props = {
  listingId: string;
  salePriceCents: number;
  quantityLeft: number;
  orderable: boolean;
  signedIn: boolean;
};

export function OrderPanel({ listingId, salePriceCents, quantityLeft, orderable, signedIn }: Props) {
  const max = Math.min(LIMITS.maxQuantityPerOrder, quantityLeft);
  const [qty, setQty] = useState(1);
  const split = splitOrder(salePriceCents, qty, DEFAULT_FEES.commissionBps, DEFAULT_FEES.customerFeeBps);
  const disabled = !orderable || quantityLeft <= 0;

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Quantity</span>
        <div className="flex items-center gap-2 rounded-full bg-cream p-1">
          <button
            type="button"
            className="h-9 w-9 rounded-full bg-white font-bold shadow transition hover:bg-mist disabled:opacity-40"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={disabled || qty <= 1}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-8 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
          <button
            type="button"
            className="h-9 w-9 rounded-full bg-white font-bold shadow transition hover:bg-mist disabled:opacity-40"
            onClick={() => setQty((q) => Math.min(max, q + 1))}
            disabled={disabled || qty >= max}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>

      <dl className="mt-6 space-y-2.5 text-sm">
        <Row label={`Subtotal (${qty} × ${formatCents(salePriceCents)})`} value={formatCents(split.subtotal)} />
        <Row label="Service fee" value={formatCents(split.customerFee)} />
        <div className="my-3 h-px bg-ink/10" />
        <Row label="You pay" value={formatCents(split.total)} strong />
      </dl>
      <p className="mt-3 text-xs text-muted">Final amount is confirmed at checkout. Taxes, if any, are shown there.</p>

      {disabled ? (
        <button type="button" className="btn btn-ink mt-6 w-full" disabled>
          {quantityLeft <= 0 ? "Sold out" : "Ordering closed"}
        </button>
      ) : signedIn ? (
        <form action={startCheckoutAction} className="mt-6">
          <input type="hidden" name="listingId" value={listingId} />
          <input type="hidden" name="quantity" value={qty} />
          <SubmitButton />
        </form>
      ) : (
        <a href={`/auth/login?next=${encodeURIComponent(`/deals/${listingId}`)}`} className="btn btn-primary mt-6 w-full">
          Sign in to reserve
        </a>
      )}
      <p className="mt-4 text-center text-xs text-muted">Pay securely with Stripe. Pickup code arrives after payment.</p>
    </div>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className={strong ? "font-bold" : "text-muted"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-xl font-extrabold" : ""}`}>{value}</dd>
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary w-full" disabled={pending} aria-busy={pending}>
      {pending ? "Reserving your order…" : "Reserve & pay"}
    </button>
  );
}
