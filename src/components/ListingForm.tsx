"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { createListingAction } from "@/actions/restaurant";
import { DIETARY_TAGS, LIMITS } from "@/lib/config";
import { formatCents, salePriceFromDiscount } from "@/lib/money";

// datetime-local strings are in the browser's timezone. Convert them to ISO here, so the server never guesses a timezone.
function localToIso(local: string): string {
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function tomorrowAt(hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, minute, 0, 0);
  return toLocalInput(d);
}
function todayAt(hour: number, minute = 0): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return toLocalInput(d);
}
function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ListingForm({ errorCode }: { errorCode?: string }) {
  const [price, setPrice] = useState("18");
  const [discount, setDiscount] = useState(50);
  const [qty, setQty] = useState(6);
  const [opens, setOpens] = useState(() => todayAt(21));
  const [closes, setCloses] = useState(() => tomorrowAt(12));
  const [pickStart, setPickStart] = useState(() => tomorrowAt(12, 30));
  const [pickEnd, setPickEnd] = useState(() => tomorrowAt(14));
  const [preview, setPreview] = useState<string | null>(null);

  const original = Math.round((Number(price) || 0) * 100);
  const sale = salePriceFromDiscount(original, discount);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const errors = useMemo(() => {
    const list: string[] = [];
    if (new Date(closes) <= new Date(opens)) list.push("Order close must be after order open.");
    if (new Date(pickEnd) <= new Date(pickStart)) list.push("Pickup end must be after pickup start.");
    if (new Date(pickStart) < new Date(opens)) list.push("Pickup cannot start before ordering opens.");
    return list;
  }, [opens, closes, pickStart, pickEnd]);

  return (
    <form action={createListingAction} className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {errorCode && (
          <p role="alert" className="rounded-2xl bg-ember/10 px-4 py-3 text-sm font-medium text-ember-deep">
            {errorMessage(errorCode)}
          </p>
        )}

        <section className="card space-y-5 p-6 sm:p-8">
          <h2 className="text-xl font-bold">The drop</h2>
          <div>
            <label className="label" htmlFor="title">Product name</label>
            <input id="title" name="title" required minLength={2} maxLength={140} className="field" placeholder="e.g. Wood-fired margherita pack (x4)" />
          </div>
          <div>
            <label className="label" htmlFor="description">Description (optional)</label>
            <textarea id="description" name="description" rows={3} maxLength={1000} className="field" placeholder="What's in it, how it's packed, reheating tips." />
          </div>

          <fieldset>
            <legend className="label">Dietary tags</legend>
            <div className="flex flex-wrap gap-2">
              {DIETARY_TAGS.map((tag) => (
                <label key={tag} className="cursor-pointer">
                  <input type="checkbox" name="dietaryTags" value={tag} className="peer sr-only" />
                  <span className="inline-flex rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-sm font-medium transition peer-checked:border-ember peer-checked:bg-ember peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-ember/30">
                    {tag}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="card space-y-5 p-6 sm:p-8">
          <h2 className="text-xl font-bold">Photo</h2>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-ink/15 bg-cream/60 p-8 text-center transition hover:border-ember hover:bg-ember/5">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Selected photo preview" className="max-h-56 rounded-2xl object-cover" />
            ) : (
              <>
                <span className="text-4xl" aria-hidden="true">📸</span>
                <span className="font-semibold">Add a photo</span>
                <span className="text-xs text-muted">JPG, PNG or WebP · up to 5 MB</span>
              </>
            )}
            <input
              type="file"
              name="image"
              accept={LIMITS.imageMimeTypes.join(",")}
              className="sr-only"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                setPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
          </label>
        </section>

        <section className="card space-y-5 p-6 sm:p-8">
          <h2 className="text-xl font-bold">Quantity & price</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="quantity">Quantity</label>
              <input id="quantity" name="quantity" type="number" min={1} max={500} value={qty} onChange={(e) => setQty(Number(e.target.value))} required className="field" />
            </div>
            <div>
              <label className="label" htmlFor="originalPriceDollars">Regular price ($)</label>
              <input id="originalPriceDollars" name="originalPriceDollars" type="number" min={1} max={10000} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required className="field" />
            </div>
            <div>
              <label className="label" htmlFor="discountPercent">Discount: {discount}% off</label>
              <input id="discountPercent" type="range" min={10} max={80} step={5} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="mt-3 w-full accent-ember" />
              <input type="hidden" name="discountPercent" value={discount} />
            </div>
          </div>
        </section>

        <section className="card space-y-5 p-6 sm:p-8">
          <h2 className="text-xl font-bold">Timing</h2>
          <p className="text-sm text-muted">Ordering opens and closes on your schedule. Times use this device&apos;s timezone.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <TimeField label="Ordering opens" value={opens} onChange={setOpens} name="orderOpensAt" />
            <TimeField label="Last order time" value={closes} onChange={setCloses} name="orderClosesAt" />
            <TimeField label="Pickup from" value={pickStart} onChange={setPickStart} name="pickupStart" />
            <TimeField label="Pickup until" value={pickEnd} onChange={setPickEnd} name="pickupEnd" />
          </div>
          {errors.length > 0 && (
            <ul className="space-y-1 text-sm text-ember-deep">
              {errors.map((e) => <li key={e}>• {e}</li>)}
            </ul>
          )}
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
        <div className="card overflow-hidden">
          <div className="aspect-[5/4] bg-linear-to-br from-ember to-saffron">
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="space-y-2 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Customer preview</p>
            <p className="text-2xl font-extrabold text-ember">
              {formatCents(sale)} <span className="ml-2 text-base text-muted line-through">{formatCents(original)}</span>
            </p>
            <p className="text-sm text-muted">{qty} available · {discount}% off</p>
          </div>
        </div>
        <div className="rounded-3xl bg-ink p-6 text-cream">
          <p className="text-sm text-cream/70">Your payout per unit</p>
          <p className="mt-1 text-3xl font-extrabold">{formatCents(Math.round(sale * 0.85))}</p>
          <p className="mt-2 text-xs text-cream/60">Estimated after the platform commission (15% default). Set by the platform admin.</p>
        </div>
        <SubmitButton disabledExtra={errors.length > 0 || original < 100} />
      </aside>

      <input type="hidden" name="orderOpensAt" value={localToIso(opens)} />
      <input type="hidden" name="orderClosesAt" value={localToIso(closes)} />
      <input type="hidden" name="pickupStart" value={localToIso(pickStart)} />
      <input type="hidden" name="pickupEnd" value={localToIso(pickEnd)} />
    </form>
  );
}

function TimeField({ label, value, onChange, name }: { label: string; value: string; onChange: (v: string) => void; name: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} className="field" required />
    </div>
  );
}

function SubmitButton({ disabledExtra }: { disabledExtra: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary btn-lg w-full" disabled={pending || disabledExtra}>
      {pending ? "Publishing…" : "Publish drop & notify customers"}
    </button>
  );
}

function errorMessage(code: string): string {
  const map: Record<string, string> = {
    invalid: "Please check the highlighted fields. Some values are out of range.",
    image: "That photo is not a supported image type or is larger than 5 MB.",
    upload: "The photo could not be uploaded. Please try again.",
    failed: "The listing could not be saved. Please try again.",
  };
  return map[code] ?? "Something went wrong.";
}
