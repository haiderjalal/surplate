import { CURRENCY } from "./config";

// All money is integer cents. Display formatting happens only here.

const formatter = (currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() });

export function formatCents(cents: number, currency: string = CURRENCY): string {
  return formatter(currency).format(cents / 100);
}

/** Percentage off, rounded to the nearest whole percent. */
export function discountPercent(originalCents: number, saleCents: number): number {
  if (originalCents <= 0) return 0;
  return Math.round((1 - saleCents / originalCents) * 100);
}

/** Sale price for a given percentage off (used by the listing form preview). */
export function salePriceFromDiscount(originalCents: number, percentOff: number): number {
  return Math.round((originalCents * (100 - percentOff)) / 100);
}

/**
 * Mirrors the SQL in reserve_listing(). The database is the source of truth;
 * this is for display only, so the UI can preview the split before checkout.
 */
export function splitOrder(saleCents: number, quantity: number, commissionBps: number, customerFeeBps: number) {
  const subtotal = saleCents * quantity;
  const customerFee = Math.round((subtotal * customerFeeBps) / 10000);
  const commission = Math.round((subtotal * commissionBps) / 10000);
  return {
    subtotal,
    customerFee,
    total: subtotal + customerFee,
    commission,
    restaurantPayout: subtotal - commission,
  };
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "Closed";
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m`;
}

export function formatTimeRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
  const day = new Intl.DateTimeFormat("en-US", { weekday: "short" });
  const s = new Date(startIso);
  const e = new Date(endIso);
  return `${day.format(s)} ${fmt.format(s)} – ${fmt.format(e)}`;
}
