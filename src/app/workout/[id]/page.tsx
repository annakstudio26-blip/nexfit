import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { WorkoutPlayer, type PlayerExercise } from "@/components/workout-player";
import { fromKg } from "@/lib/calc";
import { toDemo } from "@/lib/media";
import { MEDIA } from "@/lib/queries";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Workout" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, v = await requireViewer();
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: s, error } = await v.supabase.from("workout_sessions").select(`*, workout_sets(*, exercises(name, target_muscle, instructions, equipment, ${MEDIA}))`).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!s) notFound();
  if (s.status === "completed") redirect(`/workouts/history/${id}`);
  const ids = [...new Set(s.workout_sets.map((x) => x.exercise_id))];
  const past = must(await v.supabase.from("workout_sets").select("exercise_id, reps, weight_kg").in("exercise_id", ids).neq("session_id", id).not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(300));
  const list = new Map<number, PlayerExercise>();
  for (const x of [...s.workout_sets].sort((a, b) => a.exercise_order - b.exercise_order || a.set_number - b.set_number)) {
    const last = past.find((p) => p.exercise_id === x.exercise_id), e = x.exercises;
    if (!list.has(x.exercise_order)) list.set(x.exercise_order, { order: x.exercise_order, name: e.name, target: e.target_muscle, steps: e.instructions, loaded: e.equipment.some((k) => ["Barbell", "Dumbbells", "Kettlebell", "Machine", "Cable machine"].includes(k)), demo: toDemo(e.exercise_media), last: last ? { reps: last.reps, weight: last.weight_kg === null ? null : fromKg(last.weight_kg, v.units) } : null, sets: [] });
    list.get(x.exercise_order)!.sets.push({ id: x.id, n: x.set_number, min: x.target_reps_min, max: x.target_reps_max, hold: x.target_seconds, rest: x.rest_seconds, reps: x.reps, seconds: x.seconds, weight: x.weight_kg === null ? null : fromKg(x.weight_kg, v.units), done: Boolean(x.completed_at) });
  }
  return <WorkoutPlayer key={s.status} id={s.id} name={s.name} startedAt={s.started_at} pausedAt={s.paused_at} pausedSeconds={s.paused_seconds} units={v.units} exercises={[...list.values()]} />;
}
