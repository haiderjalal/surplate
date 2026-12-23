import Link from "next/link";
import type { Metadata } from "next";
import { signUpAction } from "@/actions/auth";
import { AuthShell } from "@/components/AuthShell";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const defaultRole = sp.role === "restaurant" ? "restaurant" : "customer";

  return (
    <AuthShell
      title={defaultRole === "restaurant" ? "Partner with Surplate" : "Save on great food"}
      subtitle={defaultRole === "restaurant" ? "Create a restaurant account. We review each partner before they go live." : "Free to join. Get drop alerts and reserve in seconds."}
    >
      {sp.error && (
        <p role="alert" className="mb-5 rounded-2xl bg-ember/10 px-4 py-3 text-sm font-medium text-ember-deep">
          We could not create that account. It may already exist, or the password is too weak.
        </p>
      )}
      <form action={signUpAction} className="space-y-5">
        <fieldset>
          <legend className="label">I am a</legend>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["customer", "Customer"],
              ["restaurant", "Restaurant"],
            ].map(([value, label]) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" name="role" value={value} defaultChecked={value === defaultRole} className="peer sr-only" />
                <span className="flex items-center justify-center rounded-2xl border border-ink/15 bg-white px-4 py-3 text-sm font-semibold transition peer-checked:border-ember peer-checked:bg-ember/10 peer-checked:text-ember-deep peer-focus-visible:ring-4 peer-focus-visible:ring-ember/30">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="fullName">Full name</label>
          <input id="fullName" name="fullName" required maxLength={120} autoComplete="name" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className="field" />
          <p className="mt-2 text-xs text-muted">At least 8 characters. Use a passphrase you do not use elsewhere.</p>
        </div>
        <button type="submit" className="btn btn-primary w-full">Create account</button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-semibold text-ink underline decoration-ember decoration-2 underline-offset-4">Sign in</Link>
      </p>
      <p className="mt-6 text-center text-xs text-muted">
        By continuing you agree to the terms and privacy policy. Restaurants also agree to the partner terms.
      </p>
    </AuthShell>
  );
}
