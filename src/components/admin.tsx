"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { deleteMedia, saveCategory, saveChallenge, saveExercise, saveProgram, setExerciseMedia, setImage } from "@/actions/admin";
import { addToWorkout } from "@/actions/workouts";
import type { Tables } from "@/lib/database.types";
import { EQUIPMENT, GOALS, LEVELS, LOCATIONS, METRICS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { ActionButton, ActionForm, Choices, Input, Select, Submit, Textarea, toast } from "./form";
import { btn } from "./ui";
import { FileUpload, IMAGE_TYPES } from "./upload";

/* eslint-disable @next/next/no-img-element -- administrators see the exact uploaded files */
const Published = ({ on }: { on: boolean }) => <label className="flex min-h-11 w-fit items-center gap-3 font-medium"><input type="checkbox" name="is_published" defaultChecked={on} className="size-5 accent-moss" />Visible to members</label>;
const text = (a?: string[]) => (a ?? []).join("\n");
const report = (r: { error?: string; message?: string }) => toast(r.error ?? r.message ?? "Saved", Boolean(r.error));

export function ExerciseForm({ e, categories }: { e: Tables<"exercises"> | null; categories: Record<string, string> }) {
  const [measure, setMeasure] = useState(e?.hold_seconds ? "time" : "reps");
  return (
    <ActionForm action={saveExercise.bind(null, e?.id ?? null)} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2"><Input label="Name" name="name" defaultValue={e?.name} /><Select label="Category" name="category_slug" options={categories} defaultValue={e?.category_slug} /><Input label="Main muscle" name="target_muscle" defaultValue={e?.target_muscle} /><Select label="Difficulty" name="difficulty" options={LEVELS} defaultValue={e?.difficulty} /></div>
      <Textarea label="Secondary muscles" hint="One per line." name="secondary_muscles" defaultValue={text(e?.secondary_muscles)} />
      <Choices label="Equipment" name="equipment" multiple options={EQUIPMENT} defaultValue={e?.equipment ?? []} hint="Select nothing for bodyweight." />
      <Textarea label="Step-by-step instructions" hint="One step per line." rows={6} name="instructions" defaultValue={text(e?.instructions)} />
      <div className="grid gap-5 sm:grid-cols-2"><Textarea label="Common mistakes" hint="One per line." rows={5} name="common_mistakes" defaultValue={text(e?.common_mistakes)} /><Textarea label="Safety tips" hint="One per line." rows={5} name="safety_tips" defaultValue={text(e?.safety_tips)} /></div>
      <Choices label="Counted in" name="measure" options={{ reps: "Reps", time: "Time" }} value={measure} onChange={setMeasure} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5"><Input label="Sets" name="default_sets" type="number" defaultValue={e?.default_sets ?? 3} />{measure === "reps" ? <><Input label="Reps from" name="reps_min" type="number" defaultValue={e?.reps_min ?? 8} /><Input label="Reps to" name="reps_max" type="number" defaultValue={e?.reps_max ?? 12} /></> : <Input label="Duration" suffix="s" name="hold_seconds" type="number" defaultValue={e?.hold_seconds ?? 30} />}<Input label="Rest" suffix="s" name="rest_seconds" type="number" defaultValue={e?.rest_seconds ?? 60} /><Input label="Effort (MET)" name="met" type="number" defaultValue={e?.met ?? 4} /></div>
      <Published on={e?.is_published ?? false} /><Submit className="justify-self-start">{e ? "Save exercise" : "Create exercise"}</Submit>
    </ActionForm>
  );
}
export function MediaManager({ exerciseId, media }: { exerciseId: string; media: Tables<"exercise_media">[] }) {
  const slots = [["demo", "Animated demonstration", "video/mp4,video/webm,image/gif", "MP4 or WebM, short and without sound. GIF works too, but files are larger. Upload MP4 and WebM for the widest support."], ["thumbnail", "Thumbnail", IMAGE_TYPES, "Shown in the library and before the video starts."], ["start", "Start position", IMAGE_TYPES, "First still on the exercise page."], ["end", "Working position", IMAGE_TYPES, "Second still on the exercise page."]] as const;
  const of = (s: string) => media.filter((m) => (s === "demo" ? m.kind === "video" || m.kind === "gif" : s === "thumbnail" ? m.kind === "thumbnail" : m.kind === "image" && m.label === (s === "start" ? "Start position" : "Working position")));
  return <div className="grid gap-8 sm:grid-cols-2">{slots.map(([slot, label, accept, hint]) => (
    <div key={slot}><h3 className="font-semibold">{label}</h3><p className="mb-3 text-sm text-muted">{hint}</p><ul className="mb-3 grid gap-3">{of(slot).map((m) => <li key={m.id} className="relative">{m.kind === "video" ? <video src={mediaUrl(m.path)} muted loop controls playsInline preload="metadata" className="aspect-[4/3] w-full rounded-[14px] bg-charcoal" /> : <img src={mediaUrl(m.path)} alt={label} loading="lazy" className="aspect-[4/3] w-full rounded-[14px] bg-charcoal object-contain" />}<p className="mt-1 text-sm text-muted">{m.mime_type}{m.path.startsWith("/") ? ", supplied with the app" : ", uploaded"}</p><ActionButton variant="none" className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-ink/80 text-paper hover:bg-ink" confirm="Remove this file from the exercise?" action={deleteMedia.bind(null, m.id)} aria-label={`Remove ${label.toLowerCase()} (${m.mime_type})`}><X className="size-5" aria-hidden /></ActionButton></li>)}</ul>
      <FileUpload bucket="media" folder={`exercises/${exerciseId}`} accept={accept} maxMb={50} compact label={of(slot).length ? "Replace" : "Upload"} onUploaded={async (path, type) => report(await setExerciseMedia(exerciseId, slot, path, type))} /></div>))}</div>;
}
export function ImageSlot({ where, id, path, label }: { where: Parameters<typeof setImage>[0]; id: string; path: string | null; label: string }) {
  return <div className="grid min-w-0 content-start gap-3 self-start">{path ? <img src={mediaUrl(path)} alt="" loading="lazy" className="aspect-[3/2] w-full rounded-[14px] bg-charcoal object-cover" /> : <div className="grid aspect-[3/2] place-items-center rounded-[14px] border border-dashed border-[#b9beb3] text-muted">No image</div>}<FileUpload bucket="media" folder={`images/${where}`} maxMb={20} maxPx={2000} compact label={path ? "Replace image" : "Upload image"} onUploaded={async (p) => report(await setImage(where, id, p))} />{path && <ActionButton variant="quiet" action={setImage.bind(null, where, id, null)} aria-label={`Remove image: ${label}`} confirm="Remove this image?">Remove image</ActionButton>}</div>;
}
export function ProgramForm({ p }: { p: Tables<"workout_programs"> | null }) {
  return (
    <ActionForm action={saveProgram.bind(null, p?.id ?? null)} noValidate className="grid gap-5"><Input label="Name" name="name" defaultValue={p?.name} /><Input label="Objective" name="objective" defaultValue={p?.objective} hint="One sentence shown on the program card." /><Textarea label="Description" rows={4} name="description" defaultValue={p?.description} />
      <Choices label="Suits these goals" name="goals" multiple options={GOALS} defaultValue={p?.goals ?? []} /><Choices label="Equipment" name="equipment" multiple options={EQUIPMENT} defaultValue={p?.equipment ?? []} />
      <div className="grid gap-4 sm:grid-cols-4"><Select label="Difficulty" name="difficulty" options={LEVELS} defaultValue={p?.difficulty} /><Select label="Place" name="location" options={LOCATIONS} defaultValue={p?.location} /><Input label="Weeks" name="duration_weeks" type="number" defaultValue={p?.duration_weeks ?? 8} /><Input label="Days a week" name="days_per_week" type="number" defaultValue={p?.days_per_week ?? 3} /></div>
      <Published on={p?.is_published ?? false} /><Submit className="justify-self-start">{p ? "Save program" : "Create program"}</Submit></ActionForm>
  );
}
export function AddExercise({ dayId, exercises }: { dayId: string; exercises: Record<string, string> }) {
  const [id, setId] = useState(Object.keys(exercises)[0] ?? "");
  return <div className="mt-4 flex flex-wrap items-end gap-3"><label className="grid min-w-60 gap-1.5 font-medium">Add an exercise<select className="field" value={id} onChange={(e) => setId(e.target.value)}>{Object.entries(exercises).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><ActionButton size="md" variant="dark" disabled={!id} action={addToWorkout.bind(null, dayId, id)}>Add</ActionButton></div>;
}
export function ChallengeForm({ c, onDone }: { c: Tables<"challenges"> | null; onDone?: () => void }) {
  return <ActionForm action={saveChallenge.bind(null, c?.id ?? null)} noValidate className="grid gap-4" onDone={onDone}><Input label="Title" name="title" defaultValue={c?.title} /><Textarea label="Description" name="description" defaultValue={c?.description} /><div className="grid grid-cols-2 gap-4"><Select label="Measured by" name="metric" options={Object.fromEntries(Object.entries(METRICS).map(([k, m]) => [k, `${m.label} (${m.unit})`]))} defaultValue={c?.metric} /><Input label="Goal" name="target" type="number" defaultValue={c?.target} /><Input label="Starts" name="starts_on" type="date" defaultValue={c?.starts_on} /><Input label="Ends" name="ends_on" type="date" defaultValue={c?.ends_on} /></div><Submit>Save challenge</Submit></ActionForm>;
}
export function CategoryForm({ c }: { c: Tables<"exercise_categories"> | null }) {
  return <ActionForm action={saveCategory.bind(null, c?.slug ?? null)} noValidate resetOnDone={!c} className="flex flex-wrap items-end gap-3"><Input label="Name" name="name" defaultValue={c?.name} className="min-w-48 flex-1" /><Input label="Order" name="sort" type="number" defaultValue={c?.sort ?? 99} className="w-24" /><button className={btn("outline")}>{c ? "Save" : "Add category"}</button></ActionForm>;
}
