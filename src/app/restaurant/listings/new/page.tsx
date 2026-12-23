import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ListingForm } from "@/components/ListingForm";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "New drop" };

export default async function NewListingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireRole(["restaurant"], "/restaurant/listings/new");
  const sp = await searchParams;

  const supabase = await createClient();
  const { data: restaurant } = await supabase.from("restaurants").select("status, stripe_charges_enabled").maybeSingle();
  if (!restaurant) redirect("/restaurant/onboarding");
  if (restaurant.status !== "approved") redirect("/restaurant?error=not_approved");

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24 pt-14">
      <Reveal>
        <Link href="/restaurant" className="text-sm font-semibold text-muted transition hover:text-ember">← Dashboard</Link>
        <h1 className="mt-4 text-5xl font-extrabold tracking-tight">Add a drop</h1>
        <p className="mt-3 max-w-xl text-muted">
          Tell customers what you have, how many, and when they can order. Nearby customers who turned on alerts are notified as soon as you publish.
        </p>
      </Reveal>
      {!restaurant.stripe_charges_enabled && (
        <p className="mt-8 rounded-2xl bg-saffron/25 px-5 py-4 text-sm font-semibold">
          Payouts are not connected yet. You can publish the drop, but customers cannot pay until payouts are set up on your dashboard.
        </p>
      )}
      <div className="mt-12">
        <ListingForm errorCode={sp.error} />
      </div>
    </div>
  );
}
