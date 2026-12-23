"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SITE } from "@/lib/config";
import { formToObject, parseForm, safeNextPath, signInSchema, signUpSchema } from "@/lib/validation";

export async function signInAction(formData: FormData) {
  const parsed = parseForm(signInSchema, formToObject(formData));
  if (!parsed.success) redirect("/auth/login?error=invalid");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  // Same message for unknown email and wrong password: avoids account enumeration.
  if (error) redirect(`/auth/login?error=credentials&next=${encodeURIComponent(parsed.data.next)}`);

  redirect(safeNextPath(parsed.data.next));
}

export async function signUpAction(formData: FormData) {
  const parsed = parseForm(signUpSchema, formToObject(formData));
  if (!parsed.success) redirect("/auth/signup?error=invalid");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Role is read by the handle_new_user() trigger. Only customer/restaurant are accepted there.
      data: { full_name: parsed.data.fullName, role: parsed.data.role },
      emailRedirectTo: `${SITE.url}/auth/callback?next=${encodeURIComponent(
        parsed.data.role === "restaurant" ? "/restaurant/onboarding" : "/deals",
      )}`,
    },
  });

  if (error) redirect(`/auth/signup?error=${encodeURIComponent(error.code ?? "signup_failed")}`);
  // With email confirmation enabled there is no session yet.
  if (!data.session) redirect("/auth/login?check_email=1");
  redirect(parsed.data.role === "restaurant" ? "/restaurant/onboarding" : "/deals");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
