import { ProgramCard } from "@/components/program-card";
import { PageHeader } from "@/components/ui";
import { WorkoutTabs } from "@/components/workout-tabs";
import { rankPrograms } from "@/lib/calc";
import { GOALS } from "@/lib/labels";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Programs" };
export default async function Page() {
  const v = await requireViewer(), programs = must(await v.supabase.from("workout_programs").select("*").is("owner_id", null).eq("is_published", true));
  return <><PageHeader title="Workouts" /><WorkoutTabs /><p className="mb-6 text-muted">Ordered by how well they fit your goal ({GOALS[v.goals.goal].toLowerCase()}), level, equipment and {v.goals.days_per_week} training days.</p><ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2">{rankPrograms(programs, v.goals).map((p, i) => <li key={p.id}><ProgramCard p={p} best={i === 0} priority={i < 2} /></li>)}</ul></>;
}
