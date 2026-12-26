import Link from "next/link";
import { WeekBars } from "@/components/charts";
import { Meter, Stat } from "@/components/ui";
import { must, requireAdmin } from "@/lib/session";
type A = { members: number; new_members_30d: number; active_members_7d: number; workouts_7d: number; posts_7d: number; open_reports: number; weekly: { week: string; workouts: number; signups: number }[]; top_exercises: { name: string; sets: number }[] };
export default async function Page() {
  const v = await requireAdmin(), a = must(await v.supabase.rpc("admin_analytics")) as unknown as A, top = a.top_exercises[0]?.sets ?? 1;
  return (
    <>{a.open_reports > 0 && <p className="mb-5 rounded-control bg-danger-soft px-4 py-3 text-danger">{a.open_reports} {a.open_reports === 1 ? "report is" : "reports are"} waiting. <Link href="/admin/community" className="font-semibold underline underline-offset-4">Review reports</Link></p>}
      <dl className="stage grid grid-cols-2 gap-6 p-6 sm:grid-cols-5"><Stat label="Members">{a.members}</Stat><Stat label="New, 30 days">{a.new_members_30d}</Stat><Stat label="Trained this week">{a.active_members_7d}</Stat><Stat label="Workouts, 7 days">{a.workouts_7d}</Stat><Stat label="Posts, 7 days">{a.posts_7d}</Stat></dl>
      <div className="mt-6 grid gap-6 lg:grid-cols-2"><section className="stage on-dark p-6"><h2 className="title mb-4 text-xl">Finished workouts per week</h2><WeekBars label="Finished workouts per week" unit="workouts" data={a.weekly.map((w) => ({ date: w.week, value: w.workouts }))} /></section><section className="stage on-dark p-6"><h2 className="title mb-4 text-xl">New members per week</h2><WeekBars label="New members per week" unit="members" data={a.weekly.map((w) => ({ date: w.week, value: w.signups }))} /></section></div>
      <section className="mt-10"><h2 className="title mb-4 text-xl">Most trained exercises, 30 days</h2>{a.top_exercises.length ? <div className="grid max-w-2xl gap-4">{a.top_exercises.map((e) => <Meter key={e.name} label={e.name} value={e.sets} max={top} text={`${e.sets} sets`} />)}</div> : <p className="text-muted">No sets have been logged in the last 30 days.</p>}</section>
      <p className="mt-8 text-sm text-muted">Totals only. Administrators cannot read a member’s weight, measurements, food, photos or coach conversation.</p></>
  );
}
