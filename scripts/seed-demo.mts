/**
 * Demo members for a DEVELOPMENT project: npm run seed:demo
 * Creates demo accounts (…@demo.nexfit.test) with twelve weeks of history, so every
 * screen can be seen with realistic data. Running it again replaces those accounts.
 * Stops when the project already has real members, unless --force is given.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database, TablesInsert } from "../src/lib/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY, DOMAIN = "@demo.nexfit.test";
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
const db = createClient<Database>(url, key, { auth: { persistSession: false } });
const password = process.env.DEMO_PASSWORD || randomBytes(9).toString("base64url");
function ok<T>({ data, error }: { data: T; error: { message: string } | null }) { if (error) throw new Error(error.message); return data as NonNullable<T>; }
async function all(table: keyof Database["public"]["Tables"], rows: object[]) { for (let i = 0; i < rows.length; i += 500) ok(await db.from(table).insert(rows.slice(i, i + 500) as never)); }
let s = 7; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]; // repeatable
const DAY = 86_400_000, now = Date.now(), date = (ago: number) => new Date(now - ago * DAY).toISOString().slice(0, 10), r1 = (n: number) => Math.round(n * 10) / 10;

const users = ok(await db.from("users").select("id, email"));
const real = users.filter((u) => !u.email.endsWith(DOMAIN)).length;
if (real && !process.argv.includes("--force")) throw new Error(`This project has ${real} real member(s). Demo data belongs in a development project. Add --force if you are sure.`);
for (const u of users.filter((u) => u.email.endsWith(DOMAIN))) { const { error } = await db.auth.admin.deleteUser(u.id); if (error) throw error; }

type P = { u: string; name: string; bio: string; goal: TablesInsert<"fitness_goals">["goal"]; from: number; to: number; cm: number; dob: string; gender: string; level: "beginner" | "intermediate" | "advanced"; days: number; place: "gym" | "home" | "outdoor"; vis: "public" | "followers"; admin?: boolean };
const people: P[] = [
  { u: "maya_demo", name: "Maya Torres", bio: "Back to lifting after a long break. Demo account.", goal: "build_muscle", from: 61.2, to: 66, cm: 168, dob: "1994-05-14", gender: "female", level: "intermediate", days: 3, place: "gym", vis: "public" },
  { u: "admin_demo", name: "Sam Okafor", bio: "Runs this demo community.", goal: "general_fitness", from: 82, to: 79, cm: 181, dob: "1988-02-03", gender: "male", level: "intermediate", days: 3, place: "gym", vis: "public", admin: true },
  { u: "jonas_demo", name: "Jonas Weber", bio: "Training for a first half marathon. Demo account.", goal: "endurance", from: 77.5, to: 75, cm: 184, dob: "1991-09-21", gender: "male", level: "intermediate", days: 3, place: "gym", vis: "public" },
  { u: "aiko_demo", name: "Aiko Tanaka", bio: "Home workouts between meetings. Demo account.", goal: "general_fitness", from: 57, to: 56, cm: 162, dob: "1997-12-02", gender: "female", level: "beginner", days: 3, place: "home", vis: "public" },
  { u: "leo_demo", name: "Leo Martins", bio: "Fewer excuses, more squats. Demo account.", goal: "lose_weight", from: 96.4, to: 86, cm: 179, dob: "1985-07-30", gender: "male", level: "beginner", days: 3, place: "gym", vis: "public" },
  { u: "nadia_demo", name: "Nadia Rahman", bio: "Strength sports. Demo account.", goal: "build_muscle", from: 68, to: 70, cm: 171, dob: "1992-03-11", gender: "female", level: "advanced", days: 4, place: "gym", vis: "followers" },
];
const programs = ok(await db.from("workout_programs").select("id, slug, name, goals, difficulty, location, days_per_week, duration_weeks, program_days(id, name, day_index, program_exercises(*, exercises(name, met, equipment, category_slug)))").is("owner_id", null)), foods = ok(await db.from("foods").select("*"));
const LEVEL = { beginner: 0, intermediate: 1, advanced: 2 }, LOAD: Record<string, number> = { Barbell: 42, Dumbbells: 12, "Cable machine": 25, Machine: 45, Kettlebell: 14 };
const ids: Record<string, string> = {}, last: Record<string, { name: string; minutes: number; sets: number; volume_kg: number; at: string }> = {};

for (const p of people) {
  const made = await db.auth.admin.createUser({ email: p.u.replace("_demo", "") + DOMAIN, password, email_confirm: true, user_metadata: { full_name: p.name } });
  if (made.error) throw made.error;
  const id = (ids[p.u] = made.data.user.id), factor = (p.gender === "male" ? 1.35 : 0.85) * (0.75 + LEVEL[p.level] * 0.3);
  ok(await db.from("users").update({ date_of_birth: p.dob, gender: p.gender, height_cm: p.cm, role: p.admin ? "admin" : "member", created_at: new Date(now - (86 - people.indexOf(p) * 9) * DAY).toISOString() }).eq("id", id));
  ok(await db.from("profiles").update({ username: p.u, full_name: p.name, bio: p.bio, visibility: p.vis, stats_visibility: p.vis, onboarded_at: new Date(now - 84 * DAY).toISOString() }).eq("id", id));
  ok(await db.from("fitness_goals").insert({ user_id: id, goal: p.goal, start_weight_kg: p.from, target_weight_kg: p.to, level: p.level, experience_months: LEVEL[p.level] * 14 + 3, location: p.place, days_per_week: p.days, session_minutes: 45, equipment: p.place === "home" ? ["Dumbbells"] : [], activity_level: "light" }));
  const done = 0.56, kgAt = (ago: number) => r1(p.from + (p.to - p.from) * done * (1 - ago / 84) + (rnd() - 0.5) * 0.5);
  await all("weight_records", Array.from({ length: 25 }, (_, i) => ({ user_id: id, recorded_on: date(84 - i * 3.5), weight_kg: kgAt(84 - i * 3.5) })));
  const dir = p.to > p.from ? 1 : -1;
  await all("body_measurements", [84, 56, 28, 1].map((ago, i) => ({ user_id: id, recorded_on: date(ago), waist_cm: r1(p.from * 0.4 + 46 - i * 0.6), chest_cm: r1(p.from * 0.35 + 67 + i * 0.5 * dir), arm_cm: r1(p.from * 0.17 + 18 + i * 0.3 * dir), thigh_cm: r1(p.from * 0.3 + 34 + i * 0.4 * dir) })));

  const plan = [...programs].sort((a, b) => fit(b) - fit(a))[0], days = [...plan.program_days].sort((a, b) => a.day_index - b.day_index);
  function fit(x: (typeof programs)[number]) { return (x.goals.includes(p.goal) ? 4 : 0) + (x.location === p.place ? 3 : 0) - Math.abs(LEVEL[x.difficulty] - LEVEL[p.level]) * 2 - Math.abs(x.days_per_week - p.days); }
  const sessions: TablesInsert<"workout_sessions">[] = [], sets: TablesInsert<"workout_sets">[] = [];
  let n = 0;
  for (let ago = 82; ago >= 1; ago--) {
    const slot = (82 - ago) % 7; if (![0, 2, 4, 5].slice(0, p.days).includes(slot) || rnd() < 0.12) continue;
    const day = days[n % days.length], sid = crypto.randomUUID(), start = new Date(`${date(ago)}T17:${String(Math.floor(rnd() * 50)).padStart(2, "0")}:00Z`).getTime(), minutes = 38 + Math.floor(rnd() * 22);
    let volume = 0, met = 0; const list = [...day.program_exercises].sort((a, b) => a.sort - b.sort), before = sets.length;
    list.forEach((x, ord) => {
      met += x.exercises.met / list.length;
      const base = x.exercises.equipment.map((e) => LOAD[e] ?? 0).find(Boolean), share = ({ legs: 1.5, glutes: 1.5, shoulders: 0.65, biceps: 0.5, triceps: 0.5 } as Record<string, number>)[x.exercises.category_slug] ?? 1;
      const kg = base && !x.hold_seconds ? Math.max(2.5, Math.round((base * factor * share * (1 + (82 - ago) * 0.0022)) / 2.5) * 2.5) : null;
      for (let k = 1; k <= x.sets; k++) {
        const reps = x.reps_min ? Math.max(1, x.reps_min + Math.floor(rnd() * (x.reps_max! - x.reps_min + 1)) - (k === x.sets && rnd() < 0.3 ? 1 : 0)) : null; volume += (kg ?? 0) * (reps ?? 0);
        sets.push({ session_id: sid, user_id: id, exercise_id: x.exercise_id, exercise_order: ord, set_number: k, target_reps_min: x.reps_min, target_reps_max: x.reps_max, target_seconds: x.hold_seconds, rest_seconds: x.rest_seconds, reps, seconds: x.hold_seconds, weight_kg: kg, completed_at: new Date(start + minutes * 60_000 * ((ord + k / x.sets) / list.length)).toISOString() });
      }
    });
    const at = new Date(start + minutes * 60_000).toISOString(), name = `${plan.name}: ${day.name}`;
    sessions.push({ id: sid, user_id: id, program_id: plan.id, day_id: day.id, name, status: "completed", started_at: new Date(start).toISOString(), completed_at: at, duration_seconds: minutes * 60, volume_kg: r1(volume), calories_estimate: Math.round((met * kgAt(ago) * minutes) / 60) });
    last[p.u] = { name, minutes, sets: sets.length - before, volume_kg: r1(volume), at }; n++;
  }
  await all("workout_sessions", sessions); await all("workout_sets", sets);
  ok(await db.from("program_enrollments").insert({ user_id: id, program_id: plan.id, sessions_completed: Math.min(n, plan.duration_weeks * plan.days_per_week - 2), started_at: new Date(now - 82 * DAY).toISOString() }));
  if (people.indexOf(p) < 2) {
    const meals = ["breakfast", "lunch", "dinner", "snack"] as const, rows: TablesInsert<"nutrition_records">[] = [];
    for (let ago = 13; ago >= 0; ago--) for (const meal of meals) { if (ago === 0 && meal === "dinner") continue; for (let k = 0; k < (meal === "snack" ? 2 : 3); k++) { const f = pick(foods), q = pick([1, 1, 1.5, 2]); rows.push({ user_id: id, logged_on: date(ago), meal, food_name: f.name, servings: q, kcal: Math.round(f.kcal * q), protein_g: r1(f.protein_g * q), carbs_g: r1(f.carbs_g * q), fat_g: r1(f.fat_g * q) }); } }
    await all("nutrition_records", rows);
    await all("water_records", Array.from({ length: 14 }, (_, i) => ({ user_id: id, logged_on: date(i), ml: i ? 1750 + Math.floor(rnd() * 5) * 250 : 1500 })));
  }
}
const all_ = Object.values(ids), follows = all_.flatMap((a) => all_.filter((b) => b !== a && rnd() < 0.6).map((b) => ({ follower_id: a, following_id: b })));
ok(await db.from("followers").insert(follows)); ok(await db.from("followers").update({ status: "accepted" }).in("follower_id", all_.filter((x) => x !== ids.jonas_demo)));
const post = (u: string, hours: number, body: string, extra: Partial<TablesInsert<"community_posts">> = {}) => ({ id: crypto.randomUUID(), author_id: ids[u], body, visibility: "public" as const, kind: "update" as const, media_path: null, workout_summary: null, created_at: new Date(now - hours * 3_600_000).toISOString(), ...extra });
const shared = (u: string) => { const { at: _at, ...w } = last[u]; void _at; return { kind: "workout" as const, workout_summary: w }; };
const posts = [post("nadia_demo", 5, "Paused squats felt slow in the best way. Everything stayed over the middle of the foot.", shared("nadia_demo")), post("leo_demo", 21, "Six kilos down since I started. The scale moved slowly, the belt did not. Two new holes.", { kind: "milestone" }), post("aiko_demo", 30, "Twenty minutes between two calls still counts.", shared("aiko_demo")), post("jonas_demo", 52, "Does anyone else sleep better on days with an easy run? I now plan mine for the evening."), post("maya_demo", 70, "First session where every set landed at the top of the range. Adding weight next time.", shared("maya_demo")), post("admin_demo", 96, "Welcome to the demo community. All members and results here are sample data.")];
await all("community_posts", posts);
const talk: [number, string, string][] = [[0, "leo_demo", "How long is the pause?"], [0, "nadia_demo", "Two full seconds. Count honestly."], [1, "maya_demo", "That is a big one. Well done."], [1, "aiko_demo", "The belt never lies."], [3, "aiko_demo", "Same here, as long as it stays easy."], [4, "admin_demo", "Top of the range on all sets is the right moment."]];
await all("comments", talk.map(([i, u, body], k) => ({ post_id: posts[i].id, author_id: ids[u], body, created_at: new Date(Date.parse(posts[i].created_at) + (k + 1) * 600_000).toISOString() })));
await all("likes", posts.flatMap((p) => all_.filter((u) => u !== p.author_id && rnd() < 0.65).map((user_id) => ({ post_id: p.id, user_id }))));
const live = ok(await db.from("challenges").select("id").gte("ends_on", date(0)));
await all("challenge_participants", live.flatMap((c) => all_.filter((u) => u !== ids.maya_demo || c !== live[0]).map((user_id) => ({ challenge_id: c.id, user_id }))));
console.log(`Demo ready: ${people.length} members.\n  Member: maya${DOMAIN}\n  Admin:  admin${DOMAIN}\n  Password for all: ${password}`);
