import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { moveWorkoutExercise, removeWorkoutExercise, updateWorkoutExercise } from "@/actions/workouts";
import type { Tables } from "@/lib/database.types";
import { toDemo } from "@/lib/media";
import { Thumb } from "./demo";
import { ActionButton, ActionForm, Input, Submit } from "./form";

type Row = Tables<"program_exercises"> & { exercises: { name: string; slug: string; exercise_media: Parameters<typeof toDemo>[0] } };
/** Editable list of exercises for a personal workout or a program day. */
export function WorkoutRows({ dayId, list }: { dayId: string; list: Row[] }) {
  const icon = "grid size-11 place-items-center rounded-control text-muted hover:bg-black/5 hover:text-ink disabled:opacity-30";
  return <ol className="border-t border-line">{list.map((x, i) => (
        <li key={x.id} className="grid gap-4 border-b border-line py-4 md:grid-cols-[8rem_1fr_auto] md:items-center"><Thumb demo={toDemo(x.exercises.exercise_media)} name={x.exercises.name} className="hidden md:block" sizes="128px" />
          <div><h2 className="font-semibold">{x.exercises.name}</h2><ActionForm action={updateWorkoutExercise.bind(null, x.id)} noValidate className="mt-2 flex flex-wrap items-end gap-3"><Input className="w-20" label="Sets" name="sets" type="number" defaultValue={x.sets} />{x.hold_seconds ? <Input className="w-28" label="Seconds" name="hold_seconds" type="number" defaultValue={x.hold_seconds} /> : <><Input className="w-24" label="Reps from" name="reps_min" type="number" defaultValue={x.reps_min!} /><Input className="w-24" label="to" name="reps_max" type="number" defaultValue={x.reps_max!} /></>}<Input className="w-28" label="Rest (s)" name="rest_seconds" type="number" defaultValue={x.rest_seconds} /><Submit variant="outline">Save</Submit></ActionForm></div>
          <div className="flex"><ActionButton variant="none" className={icon} action={moveWorkoutExercise.bind(null, dayId, x.id, -1)} disabled={i === 0} aria-label={`Move ${x.exercises.name} up`}><ArrowUp className="size-5" aria-hidden /></ActionButton><ActionButton variant="none" className={icon} action={moveWorkoutExercise.bind(null, dayId, x.id, 1)} disabled={i === list.length - 1} aria-label={`Move ${x.exercises.name} down`}><ArrowDown className="size-5" aria-hidden /></ActionButton><ActionButton variant="none" className={icon} action={removeWorkoutExercise.bind(null, x.id)} aria-label={`Remove ${x.exercises.name}`}><Trash2 className="size-5" aria-hidden /></ActionButton></div></li>))}</ol>;
}
