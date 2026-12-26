import { ClipboardList, Play, Plus } from "lucide-react";
import Link from "next/link";
import { createWorkout, setEnrollment, startWorkout } from "@/actions/workouts";
import { ActionButton, ActionForm, Input, Modal, Submit } from "@/components/form";
import { ProgramCard } from "@/components/program-card";
import { btn, Empty, LinkButton, Meter, PageHeader, Section, Tag, textLink } from "@/components/ui";
import { WorkoutTabs } from "@/components/workout-tabs";
import { rankPrograms } from "@/lib/calc";
import { plural } from "@/lib/labels";
import { getMyWorkouts, getPlan } from "@/lib/queries";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Workouts" };
export default async function Page() {
  const v = await requireViewer(), [plan, mine, programs] = await Promise.all([getPlan(v), getMyWorkouts(v), v.supabase.from("workout_programs").select("*").is("owner_id", null).eq("is_published", true).then(must)]);
  const p = plan.program, days = [...(p?.program_days ?? [])].sort((a, b) => a.day_index - b.day_index), total = p ? p.duration_weeks * p.days_per_week : 0, done = plan.enrollment?.sessions_completed ?? 0;
  return (
    <>
      <PageHeader title="Workouts" /><WorkoutTabs />
      {plan.open && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-stage bg-pistachio p-5"><p className="font-semibold">{plan.open.name} is {plan.open.status === "paused" ? "paused" : "in progress"}</p><LinkButton href={`/workout/${plan.open.id}`} variant="dark">Continue workout</LinkButton></div>}
      {p && plan.enrollment ? (
        <section className="stage on-dark p-6 sm:p-8" aria-labelledby="cur"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 id="cur" className="display text-3xl">{p.name}</h2><p className="mt-1 text-paper/75">Week {Math.min(p.duration_weeks, Math.floor(done / p.days_per_week) + 1)} of {p.duration_weeks}</p></div><div className="flex gap-2"><LinkButton href={`/workouts/programs/${p.slug}`} variant="onDark" size="sm">View program</LinkButton><ActionButton action={setEnrollment.bind(null, p.id, "paused")} variant="onDark">Pause program</ActionButton></div></div>
          <Meter dark className="mt-6" label="Program progress" value={done} max={total} text={`${done} of ${total} sessions`} />
          <ul className="mt-6 border-t border-white/12">{days.map((d) => { const next = d.id === plan.next?.id; return <li key={d.id} className="flex items-center justify-between gap-4 border-b border-white/12 py-3"><div><p className="font-semibold">{d.name} {next && <span className="ml-1"><Tag tone="green">Up next</Tag></span>}</p><p className="text-sm text-paper/70">{plural(d.program_exercises.length, "exercise")}</p></div>{!plan.open && <ActionButton action={startWorkout.bind(null, d.id)} variant={next ? "primary" : "onDark"} size="md" aria-label={`Start ${d.name}`}><Play className="size-4" aria-hidden />Start</ActionButton>}</li>; })}</ul></section>
      ) : <Section title="Recommended for you" className="!mt-0" action={<Link href="/workouts/programs" className={textLink}>All programs</Link>}><ul className="grid gap-6 md:grid-cols-3">{rankPrograms(programs, v.goals).slice(0, 3).map((x, i) => <li key={x.id}><ProgramCard p={x} best={i === 0} priority /></li>)}</ul></Section>}
      <Section title="My own workouts" action={<Modal trigger={<><Plus className="size-4" aria-hidden />New workout</>} size="sm" title="New workout"><ActionForm action={createWorkout} noValidate className="grid gap-4"><Input label="Name" name="name" placeholder="Upper body, 30 minutes" autoFocus /><Submit>Create workout</Submit></ActionForm></Modal>}>
        {mine.length ? <ul className="border-t border-line">{mine.map((w) => { const d = w.program_days[0], n = d?.program_exercises.length ?? 0; return <li key={w.id} className="flex items-center justify-between gap-4 border-b border-line py-3"><Link href={`/workouts/custom/${w.id}`} className="min-w-0 flex-1 hover:underline"><span className="block truncate font-semibold">{w.name}</span><span className="text-sm text-muted">{n ? plural(n, "exercise") : "No exercises yet"}</span></Link>{n && !plan.open ? <ActionButton action={startWorkout.bind(null, d.id)} size="md" variant="dark" aria-label={`Start ${w.name}`}><Play className="size-4" aria-hidden />Start</ActionButton> : !n && <Link href={`/workouts/custom/${w.id}`} className={btn("outline")}>Add exercises</Link>}</li>; })}</ul>
          : <Empty icon={ClipboardList} title="Build a workout from any exercise">Create one here, or open an exercise and add it.</Empty>}</Section>
    </>
  );
}
