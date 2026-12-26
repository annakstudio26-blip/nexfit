"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbFail, done, fail, parse, type ActionState } from "@/lib/action";
import { toKg } from "@/lib/calc";
import { requireViewer } from "@/lib/session";

const uuid = z.uuid();

export async function startWorkout(dayId: string): Promise<ActionState> {
  const v = await requireViewer();
  const { data, error } = await v.supabase.rpc("start_workout", { p_day_id: uuid.parse(dayId) });
  if (error) return dbFail(error, "The workout could not be started. Try again.");
  redirect(`/workout/${data}`);
}
export async function saveSet(id: string, input: { reps?: number | null; seconds?: number | null; weight?: number | null; done: boolean }): Promise<ActionState> {
  const v = await requireViewer();
  const s = z.object({ reps: z.number().int().min(0).max(1000).nullish(), seconds: z.number().int().min(0).max(14400).nullish(), weight: z.number().min(0).max(2000).nullish(), done: z.boolean() }).safeParse(input);
  if (!s.success) return fail("Check the reps and weight.");
  const { reps, seconds, weight } = s.data;
  const { data, error } = await v.supabase.from("workout_sets").update({ reps: reps ?? null, seconds: seconds ?? null, weight_kg: weight == null ? null : toKg(weight, v.units), completed_at: s.data.done ? new Date().toISOString() : null }).eq("id", uuid.parse(id)).select("id");
  if (error || !data.length) return error ? dbFail(error, "The set was not saved. Check your connection and tap again.") : fail("This workout is no longer open.");
  return { ok: true };
}
export async function pauseWorkout(id: string, pause: boolean): Promise<ActionState> {
  const v = await requireViewer();
  const { error } = await v.supabase.rpc(pause ? "pause_workout" : "resume_workout", { p_session_id: uuid.parse(id) });
  if (error) return dbFail(error);
  revalidatePath(`/workout/${id}`);
  return { ok: true };
}
export async function finishWorkout(id: string): Promise<ActionState> {
  const v = await requireViewer();
  const { error } = await v.supabase.rpc("finish_workout", { p_session_id: uuid.parse(id) });
  if (error) return dbFail(error, "The workout could not be finished. Your sets are saved; try again.");
  revalidatePath("/", "layout");
  redirect(`/workouts/history/${id}?done=1`);
}
export async function discardWorkout(id: string): Promise<ActionState> {
  const v = await requireViewer();
  const { error } = await v.supabase.from("workout_sessions").delete().eq("id", uuid.parse(id));
  if (error) return dbFail(error);
  revalidatePath("/", "layout");
  redirect("/workouts");
}

export async function toggleFavorite(exerciseId: string, on: boolean): Promise<ActionState> {
  const v = await requireViewer(), t = v.supabase.from("favorite_exercises");
  const { error } = on ? await t.insert({ user_id: v.id, exercise_id: uuid.parse(exerciseId) }) : await t.delete().eq("exercise_id", uuid.parse(exerciseId)).eq("user_id", v.id);
  if (error && error.code !== "23505") return dbFail(error);
  revalidatePath("/workouts", "layout");
  return { ok: true };
}
export async function enroll(programId: string): Promise<ActionState> {
  const v = await requireViewer();
  const { error } = await v.supabase.rpc("enroll_program", { p_program_id: uuid.parse(programId) });
  if (error) return dbFail(error);
  revalidatePath("/", "layout");
  return done("Program started");
}
export async function setEnrollment(programId: string, status: "paused" | "leave"): Promise<ActionState> {
  const v = await requireViewer(), t = v.supabase.from("program_enrollments"), id = uuid.parse(programId);
  const { error } = status === "leave" ? await t.delete().eq("program_id", id).eq("user_id", v.id) : await t.update({ status: "paused" }).eq("program_id", id).eq("user_id", v.id);
  if (error) return dbFail(error);
  revalidatePath("/", "layout");
  return done(status === "leave" ? "You left the program" : "Program paused");
}

/* ---------- personal workouts ---------- */
export async function createWorkout(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer();
  const { data, error } = parse(z.object({ name: z.string("Name your workout.").trim().min(2, "Use at least 2 characters.").max(80), exercise_id: uuid.optional() }), form);
  if (error) return error;
  const p = await v.supabase.from("workout_programs").insert({ name: data.name, owner_id: v.id }).select("id").single();
  if (p.error) return dbFail(p.error);
  const d = await v.supabase.from("program_days").insert({ program_id: p.data.id, day_index: 0, name: "Workout" }).select("id").single();
  if (d.error) return dbFail(d.error);
  if (data.exercise_id) { const r = await append(v, d.data.id, data.exercise_id); if (r.error) return r; }
  revalidatePath("/workouts", "layout");
  redirect(`/workouts/custom/${p.data.id}`);
}
async function append(v: Awaited<ReturnType<typeof requireViewer>>, dayId: string, exerciseId: string): Promise<ActionState> {
  const [e, last] = await Promise.all([
    v.supabase.from("exercises").select("*").eq("id", exerciseId).single(),
    v.supabase.from("program_exercises").select("sort").eq("day_id", dayId).order("sort", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (e.error) return dbFail(e.error);
  const { error } = await v.supabase.from("program_exercises").insert({ day_id: dayId, exercise_id: exerciseId, sort: (last.data?.sort ?? -1) + 1, sets: e.data.default_sets, reps_min: e.data.reps_min, reps_max: e.data.reps_max, hold_seconds: e.data.hold_seconds, rest_seconds: e.data.rest_seconds });
  return error ? dbFail(error) : { ok: true };
}
export async function addToWorkout(dayId: string, exerciseId: string): Promise<ActionState> {
  const v = await requireViewer(), r = await append(v, uuid.parse(dayId), uuid.parse(exerciseId));
  if (r.error) return r;
  revalidatePath("/workouts", "layout");
  return done("Exercise added");
}
export async function updateWorkoutExercise(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer(), int = (lo: number, hi: number, m: string) => z.coerce.number({ error: m }).int(m).min(lo, m).max(hi, m);
  const { data, error } = parse(z.object({ sets: int(1, 12, "Use 1 to 12 sets."), reps_min: int(1, 200, "Use 1 to 200 reps.").optional(), reps_max: int(1, 200, "Use 1 to 200 reps.").optional(), hold_seconds: int(5, 7200, "Use 5 seconds to 2 hours.").optional(), rest_seconds: int(0, 600, "Use 0 to 600 seconds.") })
    .refine((x) => !x.reps_min || !x.reps_max || x.reps_max >= x.reps_min, { path: ["reps_max"], message: "The highest number of reps must not be below the lowest." }), form);
  if (error) return error;
  const r = await v.supabase.from("program_exercises").update(data).eq("id", uuid.parse(id));
  if (r.error) return dbFail(r.error);
  revalidatePath("/workouts", "layout");
  return done("Saved");
}
export async function removeWorkoutExercise(id: string): Promise<ActionState> {
  const v = await requireViewer(), { error } = await v.supabase.from("program_exercises").delete().eq("id", uuid.parse(id));
  if (error) return dbFail(error);
  revalidatePath("/workouts", "layout");
  return done("Removed");
}
export async function moveWorkoutExercise(dayId: string, id: string, by: 1 | -1): Promise<ActionState> {
  const v = await requireViewer(), { data, error } = await v.supabase.from("program_exercises").select("id").eq("day_id", uuid.parse(dayId)).order("sort").order("id");
  if (error) return dbFail(error);
  const ids = data.map((x) => x.id), i = ids.indexOf(id), j = i + by;
  if (i < 0 || j < 0 || j >= ids.length) return {};
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const rs = await Promise.all(ids.map((x, sort) => v.supabase.from("program_exercises").update({ sort }).eq("id", x)));
  const bad = rs.find((r) => r.error)?.error;
  if (bad) return dbFail(bad);
  revalidatePath("/workouts", "layout");
  return { ok: true };
}
export async function deleteWorkout(id: string): Promise<ActionState> {
  const v = await requireViewer(), { error } = await v.supabase.from("workout_programs").delete().eq("id", uuid.parse(id)).eq("owner_id", v.id);
  if (error) return dbFail(error);
  revalidatePath("/workouts", "layout");
  redirect("/workouts");
}
