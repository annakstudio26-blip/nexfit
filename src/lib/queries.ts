import "server-only";
import { localDay, nextTrainingDay } from "@/lib/calc";
import { toDemo } from "@/lib/media";
import { must, type Viewer } from "@/lib/session";

export const MEDIA = "exercise_media(kind, path, mime_type, label, sort)";

/** Active program with the next session worked out from how many are done. */
export async function getPlan(v: Viewer) {
  const [enrolled, open, last] = await Promise.all([
    v.supabase.from("program_enrollments").select("*, workout_programs(*, program_days(id, name, day_index, program_exercises(id, sets, sort, exercises(name, target_muscle))))").eq("status", "active").maybeSingle(),
    v.supabase.from("workout_sessions").select("id, name, status, started_at").neq("status", "completed").maybeSingle(),
    v.supabase.from("workout_sessions").select("completed_at").eq("status", "completed").order("completed_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  for (const r of [enrolled, open, last]) if (r.error) throw new Error(r.error.message);
  const e = enrolled.data, p = e?.workout_programs, days = [...(p?.program_days ?? [])].sort((a, b) => a.day_index - b.day_index);
  const next = e && days.length ? days[e.sessions_completed % days.length] : null;
  const due = next ? nextTrainingDay(last.data ? localDay(last.data.completed_at!, v.tz) : null, v.today, p!.days_per_week) : null;
  return { program: p ?? null, enrollment: e, next, due, open: open.data };
}
export async function getExercises(v: Viewer) {
  const [ex, fav] = await Promise.all([
    v.supabase.from("exercises").select(`id, slug, name, category_slug, target_muscle, equipment, difficulty, ${MEDIA}`).eq("is_published", true).order("name"),
    v.supabase.from("favorite_exercises").select("exercise_id"),
  ]);
  const favs = new Set(must(fav).map((f) => f.exercise_id));
  return must(ex).map(({ exercise_media, ...e }) => ({ ...e, demo: toDemo(exercise_media), favorite: favs.has(e.id) }));
}
export type LibraryExercise = Awaited<ReturnType<typeof getExercises>>[number];
export async function getCompleted(v: Viewer, limit = 1000) {
  return must(await v.supabase.from("workout_sessions").select("id, name, completed_at, duration_seconds, calories_estimate, volume_kg").eq("status", "completed").order("completed_at", { ascending: false }).limit(limit));
}
export async function getMyWorkouts(v: Viewer) {
  return must(await v.supabase.from("workout_programs").select("id, name, program_days(id, program_exercises(id))").eq("owner_id", v.id).order("created_at", { ascending: false }));
}
export async function currentWeight(v: Viewer) {
  const { data, error } = await v.supabase.from("weight_records").select("weight_kg, recorded_on").order("recorded_on", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? { weight_kg: v.goals.start_weight_kg, recorded_on: v.today };
}
export async function siteImage(v: Viewer, key: string) {
  const { data } = await v.supabase.from("site_images").select("path, alt").eq("key", key).maybeSingle();
  return data?.path ? { path: data.path, alt: data.alt } : null;
}
