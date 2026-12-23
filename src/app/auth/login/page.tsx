import Link from "next/link";
import type { Metadata } from "next";
import { signInAction } from "@/actions/auth";
import { AuthShell } from "@/components/AuthShell";

export const metadata: Metadata = { title: "Sign in" };

const MESSAGES: Record<string, string> = {
  credentials: "That email and password don't match. Please try again.",
  invalid: "Please enter a valid email and password (8+ characters).",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; check_email?: string }>;
}) {
  const sp = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your pickup codes and orders.">
      {sp.check_email && (
        <p role="status" className="mb-5 rounded-2xl bg-mint px-4 py-3 text-sm font-medium">
          Check your inbox to confirm your email, then sign in.
        </p>
      )}
      {sp.error && (
        <p role="alert" className="mb-5 rounded-2xl bg-ember/10 px-4 py-3 text-sm font-medium text-ember-deep">
          {MESSAGES[sp.error] ?? "Something went wrong. Please try again."}
        </p>
      )}
      <form action={signInAction} className="space-y-5">
        <input type="hidden" name="next" value={sp.next ?? "/account"} />
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} className="field" />
        </div>
        <button type="submit" className="btn btn-ink w-full">Sign in</button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/auth/signup" className="font-semibold text-ink underline decoration-ember decoration-2 underline-offset-4">Create an account</Link>
      </p>
    </AuthShell>
  );
}
