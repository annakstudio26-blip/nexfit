"use client";
import { Plus } from "lucide-react";
import { addToWorkout, createWorkout } from "@/actions/workouts";
import { ActionButton, ActionForm, Input, Modal, Submit } from "./form";
export function AddToWorkout({ exerciseId, workouts }: { exerciseId: string; workouts: { id: string; name: string; day: string | undefined }[] }) {
  return (
    <Modal trigger={<><Plus className="size-4" aria-hidden />Add to a workout</>} variant="primary" title="Add to a workout">{(close) => <div className="grid gap-6">
      {workouts.length > 0 && <ul className="border-t border-line">{workouts.map((w) => w.day && <li key={w.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5"><span className="font-semibold">{w.name}</span><ActionButton action={addToWorkout.bind(null, w.day, exerciseId)} onDone={close} aria-label={`Add to ${w.name}`}>Add</ActionButton></li>)}</ul>}
      <ActionForm action={createWorkout} noValidate className="grid gap-4"><input type="hidden" name="exercise_id" value={exerciseId} /><Input label="Or start a new workout" name="name" placeholder="Name" /><Submit variant="dark">Create and add</Submit></ActionForm></div>}</Modal>
  );
}
