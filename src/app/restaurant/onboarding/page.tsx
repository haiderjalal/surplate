import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createRestaurantAction } from "@/actions/restaurant";
import { AuthShell } from "@/components/AuthShell";
import { CITIES } from "@/lib/config";

export const metadata: Metadata = { title: "Set up your restaurant" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireRole(["restaurant"], "/restaurant/onboarding");
  const sp = await searchParams;

  const supabase = await createClient();
  const { data: existing } = await supabase.from("restaurants").select("id").maybeSingle();
  if (existing) redirect("/restaurant");

  const messages: Record<string, string> = {
    invalid: "Please complete the required fields. Address and city are needed for pickup.",
    exists: "You already have a restaurant on this account.",
    failed: "We could not save your restaurant. Please try again.",
  };

  return (
    <AuthShell title="Tell us about your restaurant" subtitle="This is what customers see on every drop. You can edit it later.">
      {sp.error && (
        <p role="alert" className="mb-5 rounded-2xl bg-ember/10 px-4 py-3 text-sm font-medium text-ember-deep">
          {messages[sp.error] ?? messages.failed}
        </p>
      )}
      <form action={createRestaurantAction} className="space-y-5">
        <div>
          <label className="label" htmlFor="name">Restaurant name</label>
          <input id="name" name="name" required minLength={2} maxLength={120} className="field" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="cuisine">Cuisine</label>
            <input id="cuisine" name="cuisine" maxLength={60} placeholder="e.g. Neapolitan pizza" className="field" />
          </div>
          <div>
            <label className="label" htmlFor="city">City</label>
            <select id="city" name="city" required className="field" defaultValue="">
              <option value="" disabled>Choose a city</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="address">Pickup address</label>
          <input id="address" name="address" required minLength={5} maxLength={200} autoComplete="street-address" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="description">About (optional)</label>
          <textarea id="description" name="description" rows={3} maxLength={1000} className="field" />
        </div>
        <button type="submit" className="btn btn-primary w-full">Save and continue</button>
      </form>
    </AuthShell>
  );
}
