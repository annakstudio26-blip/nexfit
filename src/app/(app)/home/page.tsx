import { CalendarCheck, Dumbbell, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { startWorkout } from "@/actions/workouts";
import { TrendChart, WeekBars } from "@/components/charts";
import { ActionButton } from "@/components/form";
import { Avatar, Empty, LinkButton, Meter, Ring, Section, Stat, textLink } from "@/components/ui";
import { WeightForm } from "@/components/weight-form";
import { addDays, age, bmi, bmiBand, formatHeight, fromKg, goalProgress, localDay, nutritionTargets, weekStreak, weeklyActivity, weightUnit } from "@/lib/calc";
import { duration, GOALS, longDate, plural, shortDate } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { currentWeight, getCompleted, getPlan, siteImage } from "@/lib/queries";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Home" };

export default async function Page() {
  const v = await requireViewer(), { units: u, today, tz } = v, wu = weightUnit(u);
  const [plan, sessions, weights, now, food, water, banner] = await Promise.all([
    getPlan(v), getCompleted(v), v.supabase.from("weight_records").select("recorded_on, weight_kg").gte("recorded_on", addDays(today, -180)).order("recorded_on").then(must), currentWeight(v),
    v.supabase.from("nutrition_records").select("kcal, protein_g").eq("logged_on", today).then(must), v.supabase.from("water_records").select("ml").eq("logged_on", today).maybeSingle(), siteImage(v, "dashboard_banner"),
  ]);
  const kg = now.weight_kg, progress = goalProgress(v.goals.start_weight_kg, kg, v.goals.target_weight_kg), height = v.account.height_cm!, b = bmi(kg, height);
  const weeks = weeklyActivity(sessions, today, tz, 8), week = weeks.at(-1)!, streak = weekStreak(sessions, today, tz);
  const targets = nutritionTargets({ kg, cm: height, age: age(v.account.date_of_birth!, today), gender: v.account.gender, activity: v.goals.activity_level, goal: v.goals.goal, override: v.goals.kcal_target_override });
  const kcal = food.reduce((s, f) => s + f.kcal, 0), burned = sessions.reduce((s, x) => s + (x.calories_estimate ?? 0), 0);
  const todayDone = sessions.filter((s) => localDay(s.completed_at!, tz) === today), first = v.profile.full_name.split(" ")[0];
  const when = plan.due === today ? (todayDone.length ? "Next" : "Today") : plan.due === addDays(today, 1) ? "Tomorrow" : plan.due ? longDate(plan.due) : "";
  return (
    <>
      <header className="mb-6 flex items-center gap-4"><Link href="/profile" aria-label="Your profile"><Avatar path={v.profile.avatar_path} name={v.profile.full_name} size={56} /></Link><div><h1 className="display text-3xl sm:text-4xl">Welcome, {first}</h1><p className="mt-1 text-muted">{longDate(today)}{streak > 1 && `. You have trained ${streak} weeks in a row`}</p></div></header>

      <section aria-label="Your next workout" className="stage on-dark relative overflow-hidden">
        {(banner || plan.program?.image_path) && <div className="absolute inset-y-0 right-0 w-full opacity-35 md:w-3/5 md:opacity-100"><Image src={mediaUrl(banner?.path ?? plan.program!.image_path!)} alt={banner?.alt ?? ""} fill sizes="(min-width: 768px) 600px, 100vw" className="object-cover" priority /><div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/40 to-transparent" /></div>}
        <div className="relative max-w-xl p-6 sm:p-9">
          {plan.open ? <><p className="font-semibold text-pistachio">Workout {plan.open.status === "paused" ? "paused" : "in progress"}</p><h2 className="display mt-1 text-3xl sm:text-4xl">{plan.open.name}</h2><LinkButton href={`/workout/${plan.open.id}`} size="lg" className="mt-8"><Play className="size-5" aria-hidden />Continue workout</LinkButton></>
            : plan.next && plan.program ? <><p className="font-semibold text-pistachio">{when}</p><h2 className="display mt-1 text-3xl sm:text-4xl">{plan.next.name}</h2><p className="mt-2 text-paper/80">{plan.program.name}, {plural(plan.next.program_exercises.length, "exercise")} and {plural(plan.next.program_exercises.reduce((s, e) => s + e.sets, 0), "set")}</p>
              <div className="mt-8 flex flex-wrap gap-3"><ActionButton action={startWorkout.bind(null, plan.next.id)} variant="primary" size="lg"><Play className="size-5" aria-hidden />Start workout</ActionButton><LinkButton href={`/workouts/programs/${plan.program.slug ?? ""}`} variant="onDark" size="lg">View program</LinkButton></div></>
              : <><h2 className="display text-3xl sm:text-4xl">Pick a program to begin</h2><p className="mt-2 text-paper/80">We ranked them for your goal: {GOALS[v.goals.goal].toLowerCase()}.</p><LinkButton href="/workouts/programs" size="lg" className="mt-8"><Play className="size-5" aria-hidden />Start workout</LinkButton></>}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="stage on-dark p-6" aria-labelledby="w"><div className="flex flex-wrap items-start justify-between gap-4"><h2 id="w" className="title text-xl">Weight</h2><WeightForm unit={wu} current={fromKg(kg, u)} today={today} dark /></div>
          <dl className="mt-4 mb-5 flex flex-wrap gap-x-10 gap-y-4"><Stat label="Current">{fromKg(kg, u)} {wu}</Stat><Stat label="Target">{fromKg(v.goals.target_weight_kg, u)} {wu}</Stat><Stat label="Since you started">{(() => { const d = fromKg(kg - v.goals.start_weight_kg, u); return `${d > 0 ? "+" : d < 0 ? "\u2212" : ""}${Math.abs(d)} ${wu}`; })()}</Stat></dl>
          {weights.length > 1 ? <TrendChart label="Weight over the last six months" unit={wu} data={weights.map((w) => ({ date: w.recorded_on, value: fromKg(w.weight_kg, u) }))} goal={fromKg(v.goals.target_weight_kg, u)} /> : <p className="rounded-control bg-white/6 p-4 text-paper/80">Log your weight on another day to see the trend here.</p>}
        </section>
        <section className="stage on-dark flex flex-col gap-6 p-6" aria-labelledby="g"><h2 id="g" className="title text-xl">{GOALS[v.goals.goal]}</h2>
          <div className="flex items-center gap-5"><Ring value={progress}><span className="num text-3xl font-bold">{progress}%</span><span className="text-xs text-paper/70">of your goal</span></Ring><p className="text-paper/80">{progress >= 100 ? "Target reached. Set a new one in your profile when you are ready." : `${Math.abs(fromKg(v.goals.target_weight_kg - kg, u))} ${wu} to go from today.`}</p></div>
          <dl className="grid grid-cols-2 gap-5 border-t border-white/12 pt-5"><Stat label="Height">{formatHeight(height, u)}</Stat><Stat label="BMI estimate">{b}</Stat></dl><p className="text-sm text-paper/70">{bmiBand(b)} (18.5 to 24.9). BMI cannot tell muscle from fat, so treat it as one signal among several.</p>
        </section>
      </div>

      <Section title="Today"><div className="grid gap-x-10 gap-y-5 sm:grid-cols-3">
        <div><Meter label="Food, estimated" value={kcal} max={targets.kcal} text={`${kcal.toLocaleString("en")} / ${targets.kcal.toLocaleString("en")} kcal`} /><p className="mt-2"><Link href="/nutrition" className={textLink}>Log a meal</Link></p></div>
        <div><Meter label="Water" value={water.data?.ml ?? 0} max={v.goals.water_goal_ml} text={`${((water.data?.ml ?? 0) / 1000).toFixed(2)} / ${v.goals.water_goal_ml / 1000} L`} /><p className="mt-2"><Link href="/nutrition#water" className={textLink}>Add water</Link></p></div>
        <div><Meter label="Training this week" value={week.workouts} max={v.goals.days_per_week} text={`${week.workouts} / ${v.goals.days_per_week} workouts`} /><p className="mt-2 text-muted">{todayDone.length ? `${duration(todayDone.reduce((s, x) => s + (x.duration_seconds ?? 0), 0))} trained today` : "Nothing logged today yet"}</p></div>
      </div></Section>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="stage on-dark p-6" aria-labelledby="a"><h2 id="a" className="title text-xl">Weekly activity</h2><dl className="my-4 flex flex-wrap gap-x-10 gap-y-4"><Stat label="Workouts completed">{sessions.length}</Stat><Stat label="Energy burned, estimated">{burned.toLocaleString("en")} kcal</Stat></dl><p className="mb-2 text-sm text-paper/70">Training minutes per week</p><WeekBars label="Training minutes per week" unit="min" data={weeks.map((w) => ({ date: w.week, value: w.minutes }))} height={190} /></section>
        <section aria-labelledby="r"><div className="mb-3 flex items-center justify-between"><h2 id="r" className="title text-xl">Recent workouts</h2>{sessions.length > 0 && <Link href="/workouts/history" className={textLink}>See all</Link>}</div>
          {sessions.length ? <ul className="border-t border-line">{sessions.slice(0, 6).map((s) => <li key={s.id} className="border-b border-line"><Link href={`/workouts/history/${s.id}`} className="flex items-center gap-4 py-3 hover:bg-black/3"><Dumbbell className="size-5 shrink-0 text-moss" aria-hidden /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.name}</span><span className="text-sm text-muted">{shortDate(localDay(s.completed_at!, tz))}</span></span><span className="num text-right text-sm text-muted">{duration(s.duration_seconds ?? 0)}<br />{s.calories_estimate ?? 0} kcal est.</span></Link></li>)}</ul>
            : <Empty icon={CalendarCheck} title="Your history starts with one workout">Finished sessions show up here with time, volume and estimated energy.</Empty>}</section>
      </div>
    </>
  );
}
