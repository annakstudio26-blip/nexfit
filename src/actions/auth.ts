"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, done, parse, type ActionState } from "@/lib/action";
import { GOOGLE_AUTH, SITE_URL } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

const email = z.email("Enter a valid e-mail address.").max(254);
const password = z.string("Enter a password.").min(8, "Use at least 8 characters.").max(72, "Use at most 72 characters.");

export async function register(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ full_name: z.string("Enter your name.").trim().min(2, "Enter your name.").max(80), email, password }), form);
  if (error) return error;
  const supabase = await createClient();
  const r = await supabase.auth.signUp({ email: data.email, password: data.password, options: { data: { full_name: data.full_name }, emailRedirectTo: `${SITE_URL}/auth/callback?next=/onboarding` } });
  if (r.error) {
    if (r.error.code === "user_already_exists") return fail("There is already an account with this e-mail. Log in or reset your password.");
    if (r.error.code === "weak_password") return fail("That password is too easy to guess. Choose another one.", { password: "Choose a stronger password." });
    if (r.error.status === 429) return fail("Too many attempts. Wait a few minutes and try again.");
    console.error("[auth] sign-up", r.error.code, r.error.message);
    return fail("Your account could not be created. Try again in a moment.");
  }
  if (r.data.session) redirect("/onboarding");
  return { ok: true, id: data.email };
}
export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ email, password: z.string("Enter your password."), next: z.string().optional() }), form);
  if (error) return error;
  const supabase = await createClient();
  const r = await supabase.auth.signInWithPassword({ email: data.email, password: data.password });
  if (r.error) {
    if (r.error.code === "email_not_confirmed") return fail("Confirm your e-mail first. The link is in the message we sent you.");
    if (r.error.code === "invalid_credentials") return fail("The e-mail or password is not correct.");
    if (r.error.status === 429) return fail("Too many attempts. Wait a few minutes and try again.");
    console.error("[auth] sign-in", r.error.code, r.error.message);
    return fail("Login is not available right now. Try again in a moment.");
  }
  redirect(safeNext(data.next));
}
export async function loginWithGoogle(next?: string): Promise<ActionState> {
  if (!GOOGLE_AUTH) return fail("Google login is not set up for this site.");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(safeNext(next))}` } });
  if (error || !data.url) return fail("Google login could not be started.");
  redirect(data.url);
}
export async function requestReset(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ email }), form);
  if (error) return error;
  const supabase = await createClient();
  const r = await supabase.auth.resetPasswordForEmail(data.email, { redirectTo: `${SITE_URL}/auth/callback?next=/reset-password` });
  if (r.error?.status === 429) return fail("A link was sent recently. Wait a minute before asking for another.");
  if (r.error) { console.error("[auth] reset", r.error.message); return fail("The e-mail could not be sent. Try again in a moment."); }
  return { ok: true, id: data.email }; // same answer whether or not the account exists
}
export async function setPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ password, confirm: z.string("Repeat the password.") }).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." }), form);
  if (error) return error;
  const supabase = await createClient();
  const r = await supabase.auth.updateUser({ password: data.password });
  if (r.error) return fail(r.error.code === "same_password" ? "Choose a password you have not used before." : "The password could not be changed. Request a new link and try again.");
  return done("Password changed");
}
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
