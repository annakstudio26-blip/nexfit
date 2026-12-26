import { Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { enroll, setEnrollment, startWorkout } from "@/actions/workouts";
import { Thumb } from "@/components/demo";
import { ActionButton } from "@/components/form";
import { Stat } from "@/components/ui";
import { clock, LEVELS, LOCATIONS, target } from "@/lib/labels";
import { mediaUrl, toDemo } from "@/lib/media";
import { MEDIA } from "@/lib/queries";
import { requireViewer } from "@/lib/session";
export const metadata = { title: "Program" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, v = await requireViewer();
  const [{ data: p, error }, { data: open }] = await Promise.all([
    v.supabase.from("workout_programs").select(`*, program_enrollments(status, sessions_completed), program_days(*, program_exercises(*, exercises(slug, name, target_muscle, ${MEDIA})))`).eq("slug", slug).is("owner_id", null).maybeSingle(),
    v.supabase.from("workout_sessions").select("id").neq("status", "completed").maybeSingle()]);
  if (error) throw new Error(error.message);
  if (!p) notFound();
  const e = p.program_enrollments[0], days = [...p.program_days].sort((a, b) => a.day_index - b.day_index);
  return (
    <>
      <section className="stage on-dark overflow-hidden"><div className="relative aspect-[2/1] max-h-80 w-full">{p.image_path && <Image src={mediaUrl(p.image_path)} alt="" fill priority sizes="(min-width: 1024px) 1100px, 100vw" className="object-cover" />}</div>
        <div className="p-6 sm:p-8"><h1 className="display text-4xl sm:text-5xl">{p.name}</h1><p className="mt-3 text-lg text-paper/85">{p.objective}</p><p className="mt-2 max-w-[68ch] text-paper/75">{p.description}</p>
          <dl className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4"><Stat label="Duration">{p.duration_weeks} weeks</Stat><Stat label="Schedule">{p.days_per_week} days a week</Stat><Stat label="Level">{LEVELS[p.difficulty]}</Stat><Stat label="Where">{LOCATIONS[p.location]}</Stat></dl>{p.equipment.length > 0 && <p className="mt-5 text-paper/75">Equipment: {p.equipment.join(", ").toLowerCase()}</p>}
          <div className="mt-7 flex flex-wrap gap-3">{e?.status === "active" ? <><ActionButton action={setEnrollment.bind(null, p.id, "paused")} variant="onDark" size="lg">Pause program</ActionButton><ActionButton action={setEnrollment.bind(null, p.id, "leave")} confirm="Leave this program? Your progress in it is reset; finished workouts stay in your history." variant="onDark" size="lg">Leave program</ActionButton></> : <ActionButton action={enroll.bind(null, p.id)} variant="primary" size="lg">{e?.status === "paused" ? "Resume program" : e?.status === "completed" ? "Start again" : "Start this program"}</ActionButton>}</div>
          {e && e.status !== "completed" && <p className="num mt-4 text-paper/75">{e.sessions_completed} of {p.duration_weeks * p.days_per_week} sessions done</p>}</div></section>
      {days.map((d) => (
        <section key={d.id} className="mt-10"><div className="flex items-center justify-between gap-4 border-b border-ink pb-3"><h2 className="title text-xl">Day {d.day_index + 1}: {d.name}</h2>{!open && <ActionButton action={startWorkout.bind(null, d.id)} variant="dark" size="md" aria-label={`Start ${d.name}`}><Play className="size-4" aria-hidden />Start</ActionButton>}</div>
          <ul>{[...d.program_exercises].sort((a, b) => a.sort - b.sort).map((x) => <li key={x.id} className="border-b border-line"><Link href={`/workouts/exercises/${x.exercises.slug}`} className="flex items-center gap-4 py-3 hover:bg-black/3"><Thumb demo={toDemo(x.exercises.exercise_media)} name={x.exercises.name} className="w-24 shrink-0" sizes="96px" /><span className="min-w-0 flex-1"><span className="block font-semibold">{x.exercises.name}</span><span className="text-sm text-muted">{x.exercises.target_muscle}</span></span><span className="num text-right"><span className="block font-semibold">{x.sets} × {target(x)}</span><span className="text-sm text-muted">Rest {clock(x.rest_seconds)}</span></span></Link></li>)}</ul></section>
      ))}
    </>
  );
}
