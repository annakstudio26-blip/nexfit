import { CalendarCheck } from "lucide-react";
import Link from "next/link";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { WorkoutTabs } from "@/components/workout-tabs";
import { fromKg, localDay, weightUnit } from "@/lib/calc";
import { duration, longDate } from "@/lib/labels";
import { requireViewer } from "@/lib/session";
export const metadata = { title: "Workout history" };
const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const v = await requireViewer(), page = Math.max(1, Number((await searchParams).page) || 1);
  const { data, error, count } = await v.supabase.from("workout_sessions").select("id, name, completed_at, duration_seconds, calories_estimate, volume_kg", { count: "exact" }).eq("status", "completed").order("completed_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const list = data ?? [], pages = Math.ceil((count ?? 0) / SIZE);
  return (
    <><PageHeader title="Workouts" /><WorkoutTabs />
      {list.length ? <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-left"><thead><tr className="border-b border-ink text-sm text-muted"><th scope="col" className="py-2 font-medium">Workout</th><th scope="col" className="py-2 text-right font-medium">Time</th><th scope="col" className="py-2 text-right font-medium">Lifted</th><th scope="col" className="py-2 text-right font-medium">Energy, est.</th></tr></thead><tbody>{list.map((s) => <tr key={s.id} className="border-b border-line"><td className="py-3"><Link href={`/workouts/history/${s.id}`} className="font-semibold hover:underline">{s.name}</Link><p className="text-sm text-muted">{longDate(localDay(s.completed_at!, v.tz))}</p></td><td className="num text-right">{duration(s.duration_seconds ?? 0)}</td><td className="num text-right">{Math.round(fromKg(s.volume_kg, v.units)).toLocaleString("en")} {weightUnit(v.units)}</td><td className="num text-right">{s.calories_estimate ?? 0} kcal</td></tr>)}</tbody></table></div>
        : <Empty icon={CalendarCheck} title="No finished workouts yet" action={<LinkButton href="/workouts">Go to my training</LinkButton>}>Every workout you finish is saved here automatically.</Empty>}
      {pages > 1 && <nav aria-label="Pages" className="mt-6 flex items-center gap-3">{page > 1 && <LinkButton href={`?page=${page - 1}`} variant="outline" size="sm">Newer</LinkButton>}<span className="num text-muted">Page {page} of {pages}</span>{page < pages && <LinkButton href={`?page=${page + 1}`} variant="outline" size="sm">Older</LinkButton>}</nav>}</>
  );
}
