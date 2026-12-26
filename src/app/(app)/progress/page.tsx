import { Lock, Ruler } from "lucide-react";
import Link from "next/link";
import { deleteWeight, logMeasurements } from "@/actions/tracking";
import { TrendChart, WeekBars } from "@/components/charts";
import { ActionButton, ActionForm, Input, Modal, Submit } from "@/components/form";
import { AddPhoto, Photos } from "@/components/progress-photos";
import { StrengthChart } from "@/components/strength-chart";
import { Empty, LinkButton, PageHeader, Ring, Section, Stat, textLink } from "@/components/ui";
import { WeightForm } from "@/components/weight-form";
import { addDays, fromCm, fromKg, goalProgress, lengthUnit, localDay, oneRepMax, weeklyActivity, weekStreak, weightUnit } from "@/lib/calc";
import { GOALS, plural, shortDate } from "@/lib/labels";
import { getCompleted } from "@/lib/queries";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Progress" };
const PARTS = { waist_cm: "Waist", chest_cm: "Chest", arm_cm: "Arm", thigh_cm: "Thigh" } as const;
export default async function Page() {
  const v = await requireViewer(), { units: u, today, tz } = v, wu = weightUnit(u), lu = lengthUnit(u);
  const [weights, body, sessions, sets, shots] = await Promise.all([
    v.supabase.from("weight_records").select("recorded_on, weight_kg").order("recorded_on").then(must), v.supabase.from("body_measurements").select("*").order("recorded_on").then(must), getCompleted(v),
    v.supabase.from("workout_sets").select("reps, weight_kg, completed_at, exercises(name)").gt("weight_kg", 0).gt("reps", 0).gte("completed_at", addDays(today, -365)).order("completed_at", { ascending: false }).limit(1000).then(must), v.supabase.from("progress_photos").select("*").order("taken_on").order("created_at").then(must)]);
  const signed = shots.length ? must(await v.supabase.storage.from("progress-photos").createSignedUrls(shots.map((p) => p.path), 3600)) : [], url = new Map(signed.map((s) => [s.path, s.signedUrl]));
  const kg = weights.at(-1)?.weight_kg ?? v.goals.start_weight_kg, g = v.goals, pct = goalProgress(g.start_weight_kg, kg, g.target_weight_kg), weeks = weeklyActivity(sessions, today, tz, 12), hit = weeks.filter((w) => w.workouts >= g.days_per_week).length;
  const lifts = new Map<string, Map<string, number>>();
  for (const s of [...sets].reverse()) { const d = localDay(s.completed_at!, tz), m = lifts.get(s.exercises.name) ?? new Map(); m.set(d, Math.max(m.get(d) ?? 0, fromKg(oneRepMax(s.weight_kg!, s.reps!), u))); lifts.set(s.exercises.name, m); }
  const strength = [...lifts].filter(([, m]) => m.size > 1).sort((a, b) => b[1].size - a[1].size).slice(0, 12).map(([name, m]) => ({ name, data: [...m].map(([date, value]) => ({ date, value })) }));
  const measureForm = <Modal trigger={<><Ruler className="size-4" aria-hidden />Add measurements</>} size="sm" variant="dark" title="Add measurements"><ActionForm action={logMeasurements} noValidate className="grid gap-4"><Input label="Date" name="recorded_on" type="date" defaultValue={today} max={today} /><div className="grid grid-cols-2 gap-3">{(["waist", "chest", "arm", "thigh"] as const).map((k) => <Input key={k} label={PARTS[`${k}_cm`]} name={k} type="number" suffix={lu} />)}</div><p className="text-sm text-muted">Fill in what you measured. Use the same side and spot each time.</p><Submit>Save measurements</Submit></ActionForm></Modal>;
  return (
    <>
      <PageHeader title="Progress" intro={<span className="inline-flex flex-wrap items-center gap-x-2"><Lock className="size-4" aria-hidden />Everything on this page is visible only to you. <Link href="/profile/settings#privacy" className={textLink}>Privacy settings</Link></span>}><WeightForm unit={wu} current={fromKg(kg, u)} today={today} /></PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.9fr]">
        <section className="stage on-dark flex flex-col items-center gap-6 p-6 text-center" aria-labelledby="gc"><h2 id="gc" className="title text-xl">{GOALS[g.goal]}</h2><Ring value={pct} size={176}><span className="num text-4xl font-bold">{pct}%</span><span className="text-sm text-paper/70">complete</span></Ring><dl className="grid w-full grid-cols-3 gap-2"><Stat label="Start">{fromKg(g.start_weight_kg, u)}</Stat><Stat label="Now">{fromKg(kg, u)}</Stat><Stat label="Target">{fromKg(g.target_weight_kg, u)}</Stat></dl><p className="text-sm text-paper/70">All in {wu}. <Link href="/profile/settings#goals" className="text-pistachio underline underline-offset-4">Change my goal</Link></p></section>
        <section className="stage on-dark p-6" aria-labelledby="we"><h2 id="we" className="title mb-4 text-xl">Weight over time</h2>{weights.length > 1 ? <TrendChart label="Weight over time" height={280} unit={wu} data={weights.map((w) => ({ date: w.recorded_on, value: fromKg(w.weight_kg, u) }))} goal={fromKg(g.target_weight_kg, u)} /> : <p className="text-paper/75">Log your weight on a second day to draw the first line.</p>}
          {weights.length > 0 && <details className="mt-3 text-sm"><summary className="w-fit text-paper/70 hover:text-paper">Correct an entry</summary><ul className="mt-2 max-h-48 overflow-auto">{[...weights].reverse().map((w) => <li key={w.recorded_on} className="num flex items-center justify-between border-t border-white/10 py-1"><span>{shortDate(w.recorded_on)}: {fromKg(w.weight_kg, u)} {wu}</span><ActionButton variant="none" className="px-2 py-1.5 underline underline-offset-4" action={deleteWeight.bind(null, w.recorded_on)} confirm="Delete this weight entry?" aria-label={`Delete entry from ${shortDate(w.recorded_on)}`}>Delete</ActionButton></li>)}</ul></details>}</section>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="stage on-dark p-6" aria-labelledby="st"><h2 id="st" className="title text-xl">Strength</h2><p className="mt-1 mb-4 text-sm text-paper/70">Estimated one-rep max from your best set each day.</p>{strength.length ? <StrengthChart lifts={strength} unit={wu} /> : <p className="text-paper/75">Log the same weighted exercise in two sessions to see your strength trend.</p>}</section>
        <section className="stage on-dark p-6" aria-labelledby="co"><h2 id="co" className="title text-xl">Consistency</h2><p className="mt-1 mb-4 text-sm text-paper/70">You reached {g.days_per_week} workouts in {plural(hit, "week")} of the last 12. Current streak: {plural(weekStreak(sessions, today, tz), "week")}.</p><WeekBars label="Workouts per week" unit="workouts" data={weeks.map((w) => ({ date: w.week, value: w.workouts }))} goal={g.days_per_week} height={240} /></section>
      </div>
      <Section title="Body measurements" action={measureForm}>{body.length ? <div className="overflow-x-auto"><table className="num w-full min-w-[30rem] text-left"><thead><tr className="border-b border-ink text-sm text-muted"><th scope="col" className="py-2 font-medium">Date</th>{Object.values(PARTS).map((p) => <th key={p} scope="col" className="py-2 text-right font-medium">{p} ({lu})</th>)}</tr></thead><tbody>{[...body].reverse().slice(0, 12).map((r, i, arr) => <tr key={r.recorded_on} className="border-b border-line"><td className="py-2.5 font-semibold">{shortDate(r.recorded_on)}</td>{(Object.keys(PARTS) as (keyof typeof PARTS)[]).map((k) => { const prev = arr.slice(i + 1).find((x) => x[k] !== null)?.[k], d = r[k] !== null && prev ? fromCm(r[k]! - prev, u) : 0; return <td key={k} className="py-2.5 text-right">{r[k] === null ? <span className="text-muted">–</span> : <>{fromCm(r[k]!, u)}{d !== 0 && <span className="ml-1.5 text-sm text-muted">{d > 0 ? "+" : "\u2212"}{Math.abs(d)}</span>}</>}</td>; })}</tr>)}</tbody></table></div> : <Empty icon={Ruler} title="Measure once, then every few weeks">Waist, chest, arm and thigh often change before the scale does.</Empty>}</Section>
      <Section title="Progress photos" action={<AddPhoto userId={v.id} today={today} />}><Photos photos={shots.flatMap((p) => (url.get(p.path) ? [{ id: p.id, url: url.get(p.path)!, pose: p.pose, date: p.taken_on }] : []))} /></Section>
      {!sessions.length && <div className="mt-10"><LinkButton href="/workouts">Start your first workout</LinkButton></div>}
    </>
  );
}
