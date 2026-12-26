import { Share2 } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { discardWorkout } from "@/actions/workouts";
import { PostForm } from "@/components/community";
import { ActionButton, Modal } from "@/components/form";
import { LinkButton, PageHeader, Stat } from "@/components/ui";
import { fromKg, localDay, weightUnit } from "@/lib/calc";
import { clock, duration, longDate } from "@/lib/labels";
import { requireViewer } from "@/lib/session";
export const metadata = { title: "Workout summary" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const { id } = await params, { done } = await searchParams, v = await requireViewer(), u = weightUnit(v.units);
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: s, error } = await v.supabase.from("workout_sessions").select("*, workout_sets(*, exercises(name))").eq("id", id).eq("status", "completed").maybeSingle();
  if (error) throw new Error(error.message);
  if (!s) notFound();
  const groups = new Map<number, typeof s.workout_sets>();
  for (const x of [...s.workout_sets].sort((a, b) => a.exercise_order - b.exercise_order || a.set_number - b.set_number)) groups.set(x.exercise_order, [...(groups.get(x.exercise_order) ?? []), x]);
  return (
    <>
      <PageHeader title={done ? "Workout complete" : s.name} intro={done ? s.name : longDate(localDay(s.completed_at!, v.tz))}><Modal trigger={<><Share2 className="size-4" aria-hidden />Share with the community</>} variant="primary" title="Share this workout"><PostForm userId={v.id} sessionId={s.id} /></Modal>{done && <LinkButton href="/home" variant="outline">Go to Home</LinkButton>}</PageHeader>
      <dl className="stage grid grid-cols-2 gap-6 p-6 sm:grid-cols-4 sm:p-8"><Stat label="Time">{duration(s.duration_seconds ?? 0)}</Stat><Stat label="Sets">{s.workout_sets.length}</Stat><Stat label="Weight lifted">{Math.round(fromKg(s.volume_kg, v.units)).toLocaleString("en")} {u}</Stat><Stat label="Energy, estimated">{s.calories_estimate ?? 0} kcal</Stat></dl>
      <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">{[...groups.values()].map((g) => <section key={g[0].id}><h2 className="title border-b border-ink pb-2 text-lg">{g[0].exercises.name}</h2><ol>{g.map((x) => <li key={x.id} className="num flex justify-between border-b border-line py-2"><span className="text-muted">Set {x.set_number}</span><span className="font-semibold">{x.seconds ? clock(x.seconds) : `${x.reps ?? 0} reps`}{x.weight_kg ? ` at ${fromKg(x.weight_kg, v.units)} ${u}` : ""}</span></li>)}</ol></section>)}</div>
      <ActionButton className="mt-10" variant="danger" action={discardWorkout.bind(null, s.id)} confirm="Delete this workout from your history? This cannot be undone.">Delete workout</ActionButton>
    </>
  );
}
