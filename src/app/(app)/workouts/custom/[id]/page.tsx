import { Dumbbell, Play, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { deleteWorkout, startWorkout } from "@/actions/workouts";
import { ActionButton } from "@/components/form";
import { WorkoutRows } from "@/components/workout-rows";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { MEDIA } from "@/lib/queries";
import { requireViewer } from "@/lib/session";
import { z } from "zod";
export const metadata = { title: "My workout" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, v = await requireViewer();
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: w, error } = await v.supabase.from("workout_programs").select(`id, name, program_days(id, program_exercises(*, exercises(name, slug, ${MEDIA})))`).eq("id", id).eq("owner_id", v.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!w) notFound();
  const day = w.program_days[0], list = [...(day?.program_exercises ?? [])].sort((a, b) => a.sort - b.sort || a.id.localeCompare(b.id));
  return (
    <>
      <PageHeader title={w.name}>{list.length > 0 && <ActionButton action={startWorkout.bind(null, day.id)} variant="primary" size="md"><Play className="size-4" aria-hidden />Start workout</ActionButton>}<LinkButton href="/workouts/exercises" variant="outline"><Plus className="size-4" aria-hidden />Add exercises</LinkButton></PageHeader>
      {list.length ? <WorkoutRows dayId={day.id} list={list} />
        : <Empty icon={Dumbbell} title="Add your first exercise" action={<LinkButton href="/workouts/exercises">Browse exercises</LinkButton>}>Open any exercise and choose “Add to a workout”. Sets, reps and rest are filled in for you.</Empty>}
      <ActionButton className="mt-10" variant="danger" action={deleteWorkout.bind(null, w.id)} confirm={`Delete “${w.name}”? Finished sessions stay in your history.`}>Delete workout</ActionButton>
    </>
  );
}
