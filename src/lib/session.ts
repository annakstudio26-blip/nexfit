import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { localDay, type Units } from "@/lib/calc";
import { createClient } from "@/lib/supabase/server";

export async function getToday() {
  const raw = (await cookies()).get("tz")?.value ?? "UTC";
  let tz = "UTC";
  try { tz = new Intl.DateTimeFormat("en", { timeZone: decodeURIComponent(raw) }).resolvedOptions().timeZone; } catch {}
  return { tz, today: localDay(new Date().toISOString(), tz) };
}

const load = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const [account, profile, goals, time] = await Promise.all([
    supabase.from("users").select("*").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("fitness_goals").select("*").eq("user_id", id).maybeSingle(),
    getToday(),
  ]);
  if (account.error || profile.error) throw new Error("Could not load your account. Check the database connection and that migrations have run.");
  if (!account.data || !profile.data) return null;
  return { supabase, id, account: account.data, profile: profile.data, goals: goals.data, units: account.data.unit_system as Units, ...time };
});

/** Signed-in member, before onboarding is required. */
export async function requireAccount() {
  const viewer = await load();
  if (!viewer) redirect("/auth/signout");
  if (viewer.account.status === "suspended") redirect("/auth/suspended");
  return viewer;
}
/** Signed-in member who finished onboarding. */
export async function requireViewer() {
  const viewer = await requireAccount();
  if (!viewer.profile.onboarded_at || !viewer.goals) redirect("/onboarding");
  return { ...viewer, goals: viewer.goals };
}
export async function requireAdmin() {
  const viewer = await requireViewer();
  if (viewer.account.role !== "admin") redirect("/home");
  return viewer;
}
export type Viewer = Awaited<ReturnType<typeof requireViewer>>;

/** Throws on query errors so the nearest error boundary shows a retry instead of an empty screen. */
export function must<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}
