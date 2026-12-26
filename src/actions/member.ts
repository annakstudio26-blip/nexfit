"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbFail, done, fail, parse, type ActionState } from "@/lib/action";
import { toKg } from "@/lib/calc";
import { checkGoal, checkPersonal, goalFields, heightCm, LISTS, personalFields } from "@/lib/member-schema";
import { requireAccount, requireViewer } from "@/lib/session";

const first = (f: Record<string, string>) => (Object.keys(f).length ? fail(Object.values(f)[0], f) : null);
const taken = (e: { code?: string; message: string }) => (e.code === "23505" ? fail("That username is taken.", { username: "That username is taken. Try another one." }) : dbFail(e));

export async function completeOnboarding(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAccount();
  const { data, error } = parse(z.object({ ...personalFields, ...goalFields, avatar_path: z.string().optional() }), form, LISTS);
  if (error) return error;
  const cm = heightCm(data.height, data.height_in, data.unit_system), kg = toKg(data.weight, data.unit_system);
  const bad = first({ ...checkPersonal(data, v.today), ...checkGoal(data, cm, data.unit_system) });
  if (bad) return bad;
  const db = v.supabase;
  const profile = await db.from("profiles").update({ full_name: data.full_name, username: data.username, ...(data.avatar_path?.startsWith(`${v.id}/`) ? { avatar_path: data.avatar_path } : {}) }).eq("id", v.id);
  if (profile.error) return taken(profile.error);
  const results = await Promise.all([
    db.from("users").update({ date_of_birth: data.date_of_birth, gender: data.gender ?? null, height_cm: cm, unit_system: data.unit_system }).eq("id", v.id),
    db.from("weight_records").upsert({ user_id: v.id, recorded_on: v.today, weight_kg: kg }),
    db.from("fitness_goals").upsert({ user_id: v.id, start_weight_kg: kg, target_weight_kg: toKg(data.target_weight, data.unit_system), ...training(data) }),
  ]);
  const e = results.find((r) => r.error)?.error;
  if (e) return dbFail(e);
  // set last: a half-saved onboarding simply starts again
  const end = await db.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", v.id);
  if (end.error) return dbFail(end.error);
  redirect("/home");
}
const training = (d: z.output<z.ZodObject<typeof goalFields>>) => ({ goal: d.goal, level: d.level, experience_months: d.experience_months, location: d.location, days_per_week: d.days_per_week, session_minutes: d.session_minutes, equipment: d.equipment, activity_level: d.activity_level, diet: d.diet, food_restrictions: d.food_restrictions, water_goal_ml: d.water_goal_ml });

export async function savePersonal(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer();
  const { data, error } = parse(z.object({ ...personalFields, bio: z.string().trim().max(280, "Keep it under 280 characters.").default("") }), form);
  if (error) return error;
  const bad = first(checkPersonal(data, v.today));
  if (bad) return bad;
  const p = await v.supabase.from("profiles").update({ full_name: data.full_name, username: data.username, bio: data.bio }).eq("id", v.id);
  if (p.error) return taken(p.error);
  const u = await v.supabase.from("users").update({ date_of_birth: data.date_of_birth, gender: data.gender ?? null, height_cm: heightCm(data.height, data.height_in, data.unit_system), unit_system: data.unit_system }).eq("id", v.id);
  if (u.error) return dbFail(u.error);
  revalidatePath("/", "layout");
  return done("Profile saved");
}
export async function saveGoals(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer();
  const { data, error } = parse(z.object({ ...goalFields, kcal_target_override: z.coerce.number().int().min(1200, "Set at least 1,200 kcal.").max(6000, "Set at most 6,000 kcal.").optional() }), form, LISTS);
  if (error) return error;
  const kg = toKg(data.weight, v.units), target = toKg(data.target_weight, v.units);
  const bad = first(checkGoal(data, v.account.height_cm!, v.units));
  if (bad) return bad;
  const changed = data.goal !== v.goals.goal || Math.abs(target - v.goals.target_weight_kg) > 0.05;
  const [w, g] = await Promise.all([
    v.supabase.from("weight_records").upsert({ user_id: v.id, recorded_on: v.today, weight_kg: kg }),
    v.supabase.from("fitness_goals").update({ ...training(data), target_weight_kg: target, kcal_target_override: data.kcal_target_override ?? null, ...(changed ? { start_weight_kg: kg } : {}) }).eq("user_id", v.id),
  ]);
  if (w.error || g.error) return dbFail((w.error ?? g.error)!);
  revalidatePath("/", "layout");
  return done(changed ? "Goal updated. Progress restarts from today" : "Preferences saved");
}
export async function savePrivacy(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer(), vis = z.enum(["public", "followers", "private"]);
  const { data, error } = parse(z.object({ visibility: vis, stats_visibility: vis }), form);
  if (error) return error;
  const r = await v.supabase.from("profiles").update(data).eq("id", v.id);
  if (r.error) return dbFail(r.error);
  revalidatePath("/", "layout");
  return done("Privacy saved");
}
export async function setAvatar(path: string | null): Promise<ActionState> {
  const v = await requireAccount();
  if (path && !path.startsWith(`${v.id}/`)) return fail("That photo cannot be used.");
  const r = await v.supabase.from("profiles").update({ avatar_path: path }).eq("id", v.id);
  if (r.error) return dbFail(r.error);
  if (v.profile.avatar_path) await v.supabase.storage.from("avatars").remove([v.profile.avatar_path]);
  revalidatePath("/", "layout");
  return done(path ? "Photo updated" : "Photo removed");
}
/** Files first, then the account row; the database cascades to everything else. */
export async function deleteAccount(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAccount();
  if (form.get("confirm") !== v.profile.username) return fail("Type your username exactly to confirm.", { confirm: "This does not match your username." });
  for (const bucket of ["avatars", "progress-photos", "post-media"]) {
    for (;;) {
      const { data, error } = await v.supabase.storage.from(bucket).list(v.id, { limit: 100 });
      if (error) return fail("Your files could not be removed, so nothing was deleted. Try again in a moment.");
      if (!data.length) break;
      const r = await v.supabase.storage.from(bucket).remove(data.map((f) => `${v.id}/${f.name}`));
      if (r.error || !r.data.length) return fail("Your files could not be removed, so your account was kept. Try again in a moment.");
    }
  }
  const { error } = await v.supabase.rpc("delete_my_account");
  if (error) return dbFail(error, "Your account could not be deleted. Try again in a moment.");
  await v.supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
