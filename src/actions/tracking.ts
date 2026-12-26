"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFail, done, fail, parse, type ActionState } from "@/lib/action";
import { toCm, toKg } from "@/lib/calc";
import { requireViewer, type Viewer } from "@/lib/session";

const refresh = () => { for (const p of ["/home", "/nutrition", "/progress"]) revalidatePath(p); };
const day = z.iso.date("Choose a date.");
const notFuture = (d: string, v: Viewer) => (d > v.today ? fail("Choose today or an earlier date.", { recorded_on: "Choose today or an earlier date." }) : null);

export async function logWeight(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer();
  const { data, error } = parse(z.object({ weight: z.coerce.number({ error: "Enter your weight." }), recorded_on: day }), form);
  if (error) return error;
  const kg = toKg(data.weight, v.units);
  if (kg < 30 || kg > 350) return fail("Check your weight.", { weight: "Check your weight." });
  const late = notFuture(data.recorded_on, v); if (late) return late;
  const r = await v.supabase.from("weight_records").upsert({ user_id: v.id, recorded_on: data.recorded_on, weight_kg: kg });
  if (r.error) return dbFail(r.error);
  refresh(); return done("Weight saved");
}
export async function deleteWeight(date: string): Promise<ActionState> {
  const v = await requireViewer(), r = await v.supabase.from("weight_records").delete().eq("recorded_on", day.parse(date)).eq("user_id", v.id);
  if (r.error) return dbFail(r.error);
  refresh(); return done("Entry deleted");
}
export async function logMeasurements(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer(), n = z.coerce.number({ error: "Enter a number." }).positive("Enter a number above zero.").optional();
  const { data, error } = parse(z.object({ recorded_on: day, waist: n, chest: n, arm: n, thigh: n }), form);
  if (error) return error;
  const late = notFuture(data.recorded_on, v); if (late) return late;
  const limits = { waist: [30, 250], chest: [30, 250], arm: [10, 100], thigh: [20, 150] } as const, row: Record<string, number> = {}, bad: Record<string, string> = {};
  for (const k of Object.keys(limits) as (keyof typeof limits)[]) { if (data[k] === undefined) continue; const cm = toCm(data[k], v.units); if (cm < limits[k][0] || cm > limits[k][1]) bad[k] = "Check this measurement."; else row[`${k}_cm`] = cm; }
  if (Object.keys(bad).length) return fail(Object.values(bad)[0], bad);
  if (!Object.keys(row).length) return fail("Fill in at least one measurement.");
  const r = await v.supabase.from("body_measurements").upsert({ user_id: v.id, recorded_on: data.recorded_on, ...row });
  if (r.error) return dbFail(r.error);
  refresh(); return done("Measurements saved");
}
export async function addPhoto(path: string, pose: string, taken_on: string): Promise<ActionState> {
  const v = await requireViewer(), d = z.object({ pose: z.enum(["front", "side", "back"]), taken_on: day }).safeParse({ pose, taken_on });
  if (!d.success || !path.startsWith(`${v.id}/`) || taken_on > v.today) return fail("Check the date and pose.");
  const r = await v.supabase.from("progress_photos").insert({ user_id: v.id, path, ...d.data });
  if (r.error) return dbFail(r.error);
  refresh(); return done("Photo added. Only you can see it");
}
export async function deletePhoto(id: string): Promise<ActionState> {
  const v = await requireViewer(), p = await v.supabase.from("progress_photos").select("path").eq("id", z.uuid().parse(id)).single();
  if (p.error) return dbFail(p.error);
  const f = await v.supabase.storage.from("progress-photos").remove([p.data.path]);
  if (f.error) return fail("The photo could not be deleted. Try again in a moment.");
  const r = await v.supabase.from("progress_photos").delete().eq("id", id);
  if (r.error) return dbFail(r.error);
  refresh(); return done("Photo deleted");
}
export async function logFood(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer(), g = (max: number) => z.coerce.number({ error: "Enter a number." }).min(0, "Use zero or more.").max(max, "Check this amount.").default(0);
  const { data, error } = parse(z.object({ logged_on: day, meal: z.enum(["breakfast", "lunch", "dinner", "snack"]), food_name: z.string("Name the food.").trim().min(1, "Name the food.").max(120), servings: z.coerce.number({ error: "Enter the servings." }).gt(0, "Use more than zero.").max(50, "Check the servings.").default(1), kcal: z.coerce.number({ error: "Enter the calories per serving." }).min(0).max(5000, "Check the calories."), protein_g: g(500), carbs_g: g(1000), fat_g: g(500) }), form);
  if (error) return error;
  const s = data.servings, x = (n: number) => Math.round(n * s * 10) / 10, kcal = Math.round(data.kcal * s);
  if (kcal > 10000) return fail("That is more than 10,000 kcal in one entry. Check the servings.", { servings: "Check the servings." });
  const r = await v.supabase.from("nutrition_records").insert({ user_id: v.id, logged_on: data.logged_on, meal: data.meal, food_name: data.food_name, servings: s, kcal, protein_g: x(data.protein_g), carbs_g: x(data.carbs_g), fat_g: x(data.fat_g) });
  if (r.error) return dbFail(r.error);
  refresh(); return done(`${data.food_name} added`);
}
export async function deleteFood(id: string): Promise<ActionState> {
  const v = await requireViewer(), r = await v.supabase.from("nutrition_records").delete().eq("id", z.uuid().parse(id));
  if (r.error) return dbFail(r.error);
  refresh(); return done("Removed");
}
export async function addWater(date: string, ml: number): Promise<ActionState> {
  const v = await requireViewer(), r = await v.supabase.rpc("add_water", { p_date: day.parse(date), p_ml: z.number().int().min(-2000).max(2000).parse(ml) });
  if (r.error) return dbFail(r.error);
  refresh(); return { ok: true };
}
