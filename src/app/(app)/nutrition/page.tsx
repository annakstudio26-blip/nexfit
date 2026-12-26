import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { z } from "zod";
import { deleteFood } from "@/actions/tracking";
import { WeekBars } from "@/components/charts";
import { FoodForm, WaterButtons } from "@/components/food-form";
import { ActionButton } from "@/components/form";
import { Meter, PageHeader, Ring, textLink } from "@/components/ui";
import { addDays, age, nutritionTargets } from "@/lib/calc";
import { GOALS, longDate, MEALS } from "@/lib/labels";
import { currentWeight } from "@/lib/queries";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Nutrition" };
export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const v = await requireViewer(), q = (await searchParams).day, day = q && z.iso.date().safeParse(q).success && q <= v.today ? q : v.today, from = addDays(v.today, -13);
  const [items, water, foods, now, recent] = await Promise.all([
    v.supabase.from("nutrition_records").select("*").eq("logged_on", day).order("created_at").then(must), v.supabase.from("water_records").select("ml").eq("logged_on", day).maybeSingle(), v.supabase.from("foods").select("*").order("name").then(must), currentWeight(v), v.supabase.from("nutrition_records").select("logged_on, kcal").gte("logged_on", from).then(must)]);
  const t = nutritionTargets({ kg: now.weight_kg, cm: v.account.height_cm!, age: age(v.account.date_of_birth!, v.today), gender: v.account.gender, activity: v.goals.activity_level, goal: v.goals.goal, override: v.goals.kcal_target_override });
  const sum = (k: "kcal" | "protein_g" | "carbs_g" | "fat_g") => Math.round(items.reduce((s, x) => s + x[k], 0)), kcal = sum("kcal"), ml = water.data?.ml ?? 0, left = t.kcal - kcal;
  const days = Array.from({ length: 14 }, (_, i) => { const date = addDays(from, i); return { date, value: recent.filter((r) => r.logged_on === date).reduce((s, r) => s + r.kcal, 0) }; }), arrow = "grid size-11 place-items-center rounded-control border border-[#b9beb3] bg-white hover:border-ink";
  return (
    <>
      <PageHeader title="Nutrition"><nav aria-label="Day" className="flex items-center gap-2"><Link href={`/nutrition?day=${addDays(day, -1)}`} aria-label="Previous day" className={arrow}><ChevronLeft aria-hidden /></Link><span className="min-w-40 text-center font-semibold">{day === v.today ? "Today" : longDate(day)}</span>{day < v.today ? <Link href={`/nutrition?day=${addDays(day, 1)}`} aria-label="Next day" className={arrow}><ChevronRight aria-hidden /></Link> : <span className="size-11" />}</nav></PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section aria-label="Daily summary" className="stage on-dark flex flex-wrap items-center gap-x-10 gap-y-6 p-6 sm:p-8"><Ring value={(kcal / t.kcal) * 100} size={168}><span className="num text-3xl font-bold">{Math.abs(left).toLocaleString("en")}</span><span className="text-sm text-paper/70">{left >= 0 ? "kcal left" : "kcal over"}</span></Ring>
          <div className="grid min-w-56 flex-1 gap-4"><p className="num"><span className="text-xl font-bold">{kcal.toLocaleString("en")}</span> <span className="text-paper/75">of {t.kcal.toLocaleString("en")} kcal</span></p><Meter dark label="Protein" value={sum("protein_g")} max={t.protein} text={`${sum("protein_g")} / ${t.protein} g`} /><Meter dark label="Carbohydrates" value={sum("carbs_g")} max={t.carbs} text={`${sum("carbs_g")} / ${t.carbs} g`} /><Meter dark label="Fat" value={sum("fat_g")} max={t.fat} text={`${sum("fat_g")} / ${t.fat} g`} /></div></section>
        <section id="water" aria-labelledby="wt" className="stage on-dark flex flex-col justify-between gap-6 p-6 sm:p-8"><div><h2 id="wt" className="title text-xl">Water</h2><p className="num mt-3 text-4xl font-bold">{(ml / 1000).toFixed(2)} L</p></div><Meter dark label="Daily goal" value={ml} max={v.goals.water_goal_ml} text={`${Math.round((ml / v.goals.water_goal_ml) * 100)}% of ${v.goals.water_goal_ml / 1000} L`} /><WaterButtons date={day} /></section>
      </div>
      <p className="mt-4 max-w-[80ch] text-sm text-muted">{t.custom ? "You set this calorie target yourself." : <>Estimate for {GOALS[v.goals.goal].toLowerCase()}, from the Mifflin-St Jeor formula with your weight, height, age and activity. Maintenance is about {t.maintenance.toLocaleString("en")} kcal.</>} Food values are approximate. Real needs differ between people. <Link href="/profile/settings#goals" className={textLink}>Change my target</Link></p>
      <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">{(Object.keys(MEALS) as (keyof typeof MEALS)[]).map((m) => { const list = items.filter((x) => x.meal === m); return (
        <section key={m} aria-labelledby={m}><div className="flex items-center justify-between border-b border-ink pb-2"><h2 id={m} className="title text-lg">{MEALS[m]} {list.length > 0 && <span className="num ml-1 font-normal text-muted">{list.reduce((s, x) => s + x.kcal, 0)} kcal</span>}</h2><FoodForm foods={foods} date={day} meal={m} /></div>
          {list.length ? <ul>{list.map((x) => <li key={x.id} className="flex items-center gap-3 border-b border-line py-2.5"><div className="min-w-0 flex-1"><p className="truncate font-semibold">{x.food_name}</p><p className="num text-sm text-muted">{x.servings} × serving, P {Math.round(x.protein_g)} g, C {Math.round(x.carbs_g)} g, F {Math.round(x.fat_g)} g</p></div><span className="num">{x.kcal} kcal</span><ActionButton variant="none" className="grid size-10 place-items-center rounded-control text-muted hover:bg-black/5 hover:text-danger" action={deleteFood.bind(null, x.id)} aria-label={`Remove ${x.food_name}`}><X className="size-4" aria-hidden /></ActionButton></li>)}</ul> : <p className="py-3 text-muted">Nothing logged.</p>}</section>); })}</div>
      <section className="stage on-dark mt-10 p-6" aria-labelledby="fd"><h2 id="fd" className="title mb-4 text-xl">Last 14 days</h2><WeekBars label="Calories per day" unit="kcal" name="Day" data={days} goal={t.kcal} /></section>
    </>
  );
}
