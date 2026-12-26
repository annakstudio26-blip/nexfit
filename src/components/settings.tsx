"use client";
import { useState } from "react";
import { deleteAccount, saveGoals, savePersonal, savePrivacy, setAvatar } from "@/actions/member";
import type { Units } from "@/lib/calc";
import { VISIBILITY } from "@/lib/labels";
import { ActionButton, ActionForm, Choices, Input, Submit, Textarea, toast } from "./form";
import { BodyFields, GoalFields, NutritionFields, PersonalFields, TrainingFields, UnitChoice, type Defaults } from "./member-fields";
import { Avatar } from "./ui";
import { FileUpload } from "./upload";

export function PersonalSettings({ userId, d, bio, units: initial, today, avatar, metric, imperial }: { userId: string; d: Defaults; bio: string; units: Units; today: string; avatar: string | null; metric: Defaults; imperial: Defaults }) {
  const [units, setUnits] = useState(initial);
  return <><div className="mb-6 flex flex-wrap items-center gap-4"><Avatar path={avatar} name={d.full_name ?? ""} size={80} /><FileUpload bucket="avatars" folder={userId} maxMb={5} maxPx={512} compact label={avatar ? "Change photo" : "Upload photo"} onUploaded={async (p) => { const r = await setAvatar(p); toast(r.error ?? r.message!, Boolean(r.error)); }} />{avatar && <ActionButton size="md" variant="quiet" action={setAvatar.bind(null, null)}>Remove photo</ActionButton>}</div>
    <ActionForm action={savePersonal} noValidate className="grid gap-5"><PersonalFields d={d} /><Textarea label="Bio" name="bio" defaultValue={bio} maxLength={280} /><UnitChoice units={units} onChange={setUnits} /><BodyFields d={{ ...d, ...(units === "metric" ? metric : imperial) }} units={units} today={today} /><Submit className="justify-self-start">Save profile</Submit></ActionForm></>;
}
export function GoalSettings({ d, units, kcal, estimate }: { d: Defaults; units: Units; kcal: number | null; estimate: number }) {
  return <ActionForm action={saveGoals} noValidate className="grid gap-5"><GoalFields d={d} units={units} /><TrainingFields d={d} /><NutritionFields d={d} /><Input label="Own calorie target (optional)" name="kcal_target_override" type="number" suffix="kcal" defaultValue={kcal ?? ""} hint={`Leave empty to use the estimate, about ${estimate.toLocaleString("en")} kcal.`} /><Submit className="justify-self-start">Save goals and preferences</Submit></ActionForm>;
}
export function PrivacySettings({ visibility, stats }: { visibility: string; stats: string }) {
  return <ActionForm action={savePrivacy} className="grid gap-5"><Choices label="Who can open my profile" name="visibility" options={VISIBILITY} defaultValue={visibility} hint="With “Followers only”, people can find your name but must be approved to see posts. With “Only me”, you do not appear in search." /><Choices label="Who can see my workout totals" name="stats_visibility" options={VISIBILITY} defaultValue={stats} hint="Workouts, active weeks and weight lifted. Body weight, measurements, food and photos are never shared." /><Submit className="justify-self-start">Save privacy</Submit></ActionForm>;
}
export function DeleteAccount({ username }: { username: string }) {
  return <ActionForm action={deleteAccount} noValidate className="grid max-w-md gap-4"><Input label={`Type ${username} to confirm`} name="confirm" autoComplete="off" /><Submit variant="danger" className="justify-self-start">Delete my account</Submit></ActionForm>;
}
