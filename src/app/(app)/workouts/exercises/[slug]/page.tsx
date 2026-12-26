import { ShieldCheck, TriangleAlert } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AddToWorkout } from "@/components/add-to-workout";
import { TrendChart } from "@/components/charts";
import { ExerciseDemo } from "@/components/demo";
import { FavoriteButton } from "@/components/library";
import { Section, Stat, Tag } from "@/components/ui";
import { fromKg, localDay, oneRepMax, weightUnit } from "@/lib/calc";
import { clock, LEVELS, target } from "@/lib/labels";
import { toDemo } from "@/lib/media";
import { getMyWorkouts, MEDIA } from "@/lib/queries";
import { requireViewer } from "@/lib/session";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, v = await requireViewer();
  const { data: e, error } = await v.supabase.from("exercises").select(`*, ${MEDIA}`).eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  if (!e) notFound();
  const [fav, mine, sets] = await Promise.all([v.supabase.from("favorite_exercises").select("exercise_id").eq("exercise_id", e.id).maybeSingle(), getMyWorkouts(v),
    v.supabase.from("workout_sets").select("reps, weight_kg, completed_at").eq("exercise_id", e.id).gt("weight_kg", 0).gt("reps", 0).not("completed_at", "is", null).order("completed_at").limit(1000)]);
  const demo = toDemo(e.exercise_media), best = new Map<string, number>();
  for (const s of sets.data ?? []) { const d = localDay(s.completed_at!, v.tz); best.set(d, Math.max(best.get(d) ?? 0, oneRepMax(s.weight_kg!, s.reps!))); }
  const trend = [...best].map(([date, kg]) => ({ date, value: fromKg(kg, v.units) }));
  return (
    <article>
      <title>{`${e.name} | NEXFIT`}</title>
      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div><ExerciseDemo demo={demo} name={e.name} priority />
          {demo.stills.length > 0 && <ul className="mt-3 grid grid-cols-2 gap-3">{demo.stills.map((s) => <li key={s.src}><div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-charcoal"><Image src={s.src} alt={`${e.name}: ${s.label.toLowerCase() || "position"}`} fill sizes="(min-width: 1024px) 320px, 50vw" className="object-cover" /></div><p className="mt-1.5 text-sm text-muted">{s.label}</p></li>)}</ul>}</div>
        <div><Tag>{LEVELS[e.difficulty]}</Tag><h1 className="display mt-3 text-4xl">{e.name}</h1>
          <dl className="mt-5 grid gap-3 border-t border-line pt-5"><div><dt className="text-sm text-muted">Works mainly</dt><dd className="flex items-center gap-2 font-semibold"><span className="size-3 rounded-full bg-pistachio ring-1 ring-black/20" aria-hidden />{e.target_muscle}</dd></div>{e.secondary_muscles.length > 0 && <div><dt className="text-sm text-muted">Also works</dt><dd>{e.secondary_muscles.join(", ")}</dd></div>}<div><dt className="text-sm text-muted">Equipment</dt><dd>{e.equipment.join(", ") || "None"}</dd></div></dl>
          <dl className="stage mt-5 grid grid-cols-3 gap-4 p-5"><Stat label="Sets">{e.default_sets}</Stat><Stat label={e.hold_seconds ? "Time" : "Reps"}>{target(e).replace(" reps", "")}</Stat><Stat label="Rest">{clock(e.rest_seconds)}</Stat></dl>
          <div className="mt-5 flex flex-wrap gap-2"><AddToWorkout exerciseId={e.id} workouts={mine.map((w) => ({ id: w.id, name: w.name, day: w.program_days[0]?.id }))} /><FavoriteButton id={e.id} on={Boolean(fav.data)} name={e.name} full /></div></div>
      </div>
      <div className="grid gap-x-12 lg:grid-cols-[1.35fr_1fr]">
        <Section title="How to do it"><ol className="grid gap-4">{e.instructions.map((s, i) => <li key={i} className="flex gap-4"><span className="num grid size-8 shrink-0 place-items-center rounded-full bg-ink font-bold text-paper">{i + 1}</span><span className="pt-1">{s}</span></li>)}</ol></Section>
        <div><Section title="Common mistakes"><ul className="grid gap-2.5">{e.common_mistakes.map((s) => <li key={s} className="flex gap-3"><TriangleAlert className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />{s}</li>)}</ul></Section><Section title="Safety"><ul className="grid gap-2.5">{e.safety_tips.map((s) => <li key={s} className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-moss" aria-hidden />{s}</li>)}</ul></Section></div>
      </div>
      {trend.length > 1 && <Section title="Your strength"><div className="stage on-dark p-6"><p className="mb-4 text-paper/75">Estimated one-rep max from your best set each day (Epley formula).</p><TrendChart label={`Estimated one-rep max, ${e.name}`} unit={weightUnit(v.units)} data={trend} /></div></Section>}
    </article>
  );
}
