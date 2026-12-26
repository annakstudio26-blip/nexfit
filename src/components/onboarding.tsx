"use client";
import clsx from "clsx";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { completeOnboarding } from "@/actions/member";
import type { ActionState } from "@/lib/action";
import type { Units } from "@/lib/calc";
import { checkGoal, checkPersonal, goalFields, heightCm, LISTS, personalFields } from "@/lib/member-schema";
import { parse } from "@/lib/action";
import { ActionForm, Submit, toast } from "./form";
import { BodyFields, GoalFields, NutritionFields, PersonalFields, TrainingFields, UnitChoice } from "./member-fields";
import { btn } from "./ui";
import { FileUpload } from "./upload";

const p = personalFields, g = goalFields;
const steps = [
  { title: "What should we call you?", intro: "This is how you appear to other members.", schema: z.object({ full_name: p.full_name, username: p.username }) },
  { title: "About your body", intro: "Only you can see this. It powers your calorie and BMI estimates.", schema: z.object({ unit_system: p.unit_system, date_of_birth: p.date_of_birth, gender: p.gender, height: p.height, height_in: p.height_in }) },
  { title: "What are you training for?", intro: "Your goal decides which programs and calorie targets we suggest.", schema: z.object({ unit_system: p.unit_system, goal: g.goal, weight: g.weight, target_weight: g.target_weight }) },
  { title: "How do you train?", intro: "We only recommend programs that fit your week and your equipment.", schema: z.object({ level: g.level, days_per_week: g.days_per_week }) },
  { title: "Food and water", intro: "The coach uses this for its suggestions. You can change everything later.", schema: z.object({ diet: g.diet }) },
];
const fieldsOf = (s: number) => Object.keys(steps[s].schema.shape);

export function Onboarding({ userId, name, username, today }: { userId: string; name: string; username: string; today: string }) {
  const [step, setStep] = useState(0), [units, setUnits] = useState<Units>("metric"), wrap = useRef<HTMLDivElement>(null), heading = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) heading.current?.focus(); }, [step]);
  const go = (n: number) => { moved.current = true; setStep(n); };
  async function submit(prev: ActionState, form: FormData): Promise<ActionState> {
    const { data, error } = parse(steps[step].schema as unknown as z.ZodType<object>, form, LISTS);
    let bad = error?.fields ?? {};
    if (data && step === 1) bad = checkPersonal(data as never, today);
    if (data && step === 2) { const cm = heightCm(Number(form.get("height")), Number(form.get("height_in") ?? 0), units); bad = checkGoal(data as never, cm, units); }
    if (Object.keys(bad).length) return { error: Object.values(bad)[0], fields: bad };
    if (step < steps.length - 1) { go(step + 1); return {}; }
    const r = await completeOnboarding(prev, form);
    if (r?.fields) { const at = steps.findIndex((_, i) => fieldsOf(i).some((f) => r.fields![f])); if (at >= 0) go(at); }
    if (r?.error) toast(r.error, true);
    return r ?? {};
  }
  const s = steps[step], pane = (i: number) => ({ hidden: i !== step, className: "grid gap-6" });
  return (
    <div ref={wrap}>
      <div className="mb-8"><div className="flex gap-1.5" aria-hidden>{steps.map((x, i) => <span key={x.title} className={clsx("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-moss" : "bg-black/12")} />)}</div><p className="num mt-3 text-sm text-muted">Step {step + 1} of {steps.length}</p>
        <h1 ref={heading} tabIndex={-1} className="display mt-1 text-4xl outline-none">{s.title}</h1><p className="mt-2 text-muted">{s.intro}</p></div>
      <ActionForm action={submit} noValidate>
        <div {...pane(0)}><PersonalFields d={{ full_name: name, username: username.startsWith("athlete_") ? "" : username }} /><FileUpload bucket="avatars" folder={userId} maxMb={5} maxPx={512} name="avatar_path" label="Add a profile picture (optional)" /></div>
        <div {...pane(1)}><UnitChoice units={units} onChange={setUnits} /><BodyFields d={{}} units={units} today={today} /></div>
        <div {...pane(2)}><GoalFields d={{}} units={units} /></div>
        <div {...pane(3)}><TrainingFields d={{}} /></div>
        <div {...pane(4)}><NutritionFields d={{}} /></div>
        <div className="mt-8 flex justify-between gap-3">{step > 0 ? <button type="button" className={btn("quiet", "lg")} onClick={() => go(step - 1)}><ArrowLeft className="size-4" aria-hidden />Back</button> : <span />}<Submit size="lg">{step === steps.length - 1 ? "Finish and see my plan" : "Continue"}</Submit></div>
      </ActionForm>
    </div>
  );
}
