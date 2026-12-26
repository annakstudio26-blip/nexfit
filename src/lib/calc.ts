import type { Enums, Tables } from "@/lib/database.types";

export type Units = "metric" | "imperial";
export const KG_PER_LB = 0.45359237, CM_PER_IN = 2.54;
export const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
export const toKg = (n: number, u: Units) => (u === "imperial" ? round(n * KG_PER_LB, 2) : n);
export const fromKg = (kg: number, u: Units) => round(u === "imperial" ? kg / KG_PER_LB : kg, 1);
export const toCm = (n: number, u: Units) => (u === "imperial" ? round(n * CM_PER_IN, 1) : n);
export const fromCm = (cm: number, u: Units) => round(u === "imperial" ? cm / CM_PER_IN : cm, 1);
export const weightUnit = (u: Units) => (u === "imperial" ? "lb" : "kg");
export const lengthUnit = (u: Units) => (u === "imperial" ? "in" : "cm");
export const formatHeight = (cm: number, u: Units) => {
  if (u === "metric") return `${round(cm)} cm`;
  const inches = Math.round(cm / CM_PER_IN);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};

/* ---------- dates (plain YYYY-MM-DD strings, so no time zone surprises) ---------- */
export const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekStart = (iso: string) => addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
export const localDay = (timestamp: string, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(timestamp));
export function age(dob: string, today: string) {
  const [y, m, d] = dob.split("-").map(Number), [ty, tm, td] = today.split("-").map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

/* ---------- body ---------- */
export const bmi = (kg: number, cm: number) => round(kg / (cm / 100) ** 2);
/** WHO adult bands. BMI does not distinguish muscle from fat. */
export const bmiBand = (v: number) => (v < 18.5 ? "Below the reference range" : v < 25 ? "Within the reference range" : v < 30 ? "Above the reference range" : "Well above the reference range");
export const minHealthyKg = (cm: number) => round(18.5 * (cm / 100) ** 2);

/** Share of the way from start to target, 0-100. A target equal to the start counts as "hold within 1.5 kg". */
export function goalProgress(start: number, current: number, target: number) {
  if (Math.abs(target - start) < 0.5) return Math.abs(current - target) <= 1.5 ? 100 : 0;
  return Math.round(Math.min(1, Math.max(0, (current - start) / (target - start))) * 100);
}

/* ---------- nutrition ---------- */
const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 } as const;
const ADJUST: Record<Enums<"goal_type">, number> = { lose_weight: 0.8, gain_weight: 1.1, build_muscle: 1.08, recomposition: 0.95, endurance: 1, general_fitness: 1 };
export type Targets = { kcal: number; protein: number; carbs: number; fat: number; maintenance: number; custom: boolean };
/** Mifflin-St Jeor resting energy × activity × goal adjustment, never below a conservative floor. */
export function nutritionTargets(p: { kg: number; cm: number; age: number; gender: string | null; activity: string; goal: Enums<"goal_type">; override?: number | null }): Targets {
  const sex = p.gender === "male" ? 5 : p.gender === "female" ? -161 : -78;
  const maintenance = (10 * p.kg + 6.25 * p.cm - 5 * p.age + sex) * (ACTIVITY[p.activity as keyof typeof ACTIVITY] ?? ACTIVITY.light);
  // no deficit under 18 or when already below the healthy range
  const factor = ADJUST[p.goal] < 1 && (p.age < 18 || bmi(p.kg, p.cm) < 18.5) ? 1 : ADJUST[p.goal];
  const floor = p.gender === "female" ? 1200 : 1500;
  const kcal = p.override ?? Math.round(Math.max(floor, maintenance * factor) / 10) * 10;
  // protein is based on a reference weight so targets stay realistic at a high body weight
  const ref = Math.min(p.kg, 27 * (p.cm / 100) ** 2);
  const protein = Math.round(ref * (["build_muscle", "lose_weight", "recomposition"].includes(p.goal) ? 1.8 : 1.5));
  const fat = Math.round((kcal * 0.28) / 9);
  return { kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)), maintenance: Math.round(maintenance / 10) * 10, custom: Boolean(p.override) };
}

/* ---------- training ---------- */
type Done = Pick<Tables<"workout_sessions">, "completed_at" | "duration_seconds">;
export function weeklyActivity(sessions: Done[], today: string, tz: string, weeks: number) {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  const out = Array.from({ length: weeks }, (_, i) => ({ week: addDays(first, i * 7), workouts: 0, minutes: 0 }));
  for (const s of sessions) {
    const i = Math.floor(dayDiff(first, localDay(s.completed_at!, tz)) / 7);
    if (out[i]) { out[i].workouts++; out[i].minutes += Math.round((s.duration_seconds ?? 0) / 60); }
  }
  return out;
}
/** Consecutive weeks with a workout. The current week only counts once it has one, and never breaks the streak. */
export function weekStreak(sessions: Done[], today: string, tz: string) {
  const weeks = new Set(sessions.map((s) => weekStart(localDay(s.completed_at!, tz))));
  let w = weekStart(today), n = 0;
  if (!weeks.has(w)) w = addDays(w, -7);
  while (weeks.has(w)) { n++; w = addDays(w, -7); }
  return n;
}
/** Epley estimate; only meaningful up to about 12 reps. */
export const oneRepMax = (kg: number, reps: number) => (reps <= 1 ? kg : round(kg * (1 + Math.min(reps, 12) / 30)));

type Program = Pick<Tables<"workout_programs">, "goals" | "difficulty" | "location" | "equipment" | "days_per_week">;
type Goals = Pick<Tables<"fitness_goals">, "goal" | "level" | "location" | "equipment" | "days_per_week">;
const LEVEL = { beginner: 0, intermediate: 1, advanced: 2 };
export function programFit(p: Program, g: Goals) {
  const gap = LEVEL[p.difficulty] - LEVEL[g.level];
  let score = (p.goals.includes(g.goal) ? 5 : 0) + (gap === 0 ? 4 : gap === -1 ? 1 : gap === 1 ? -4 : -8);
  if (g.location !== "gym") {
    // away from the gym, a program needs equipment the member actually has
    const missing = p.equipment.filter((x) => !g.equipment.includes(x)).length;
    score += missing ? -4 - missing : 3;
  }
  score += p.location === g.location ? 2 : 0;
  const days = p.days_per_week - g.days_per_week;
  return score - (days > 0 ? days * 2 : -days * 0.5);
}
export const rankPrograms = <T extends Program>(programs: T[], g: Goals) => [...programs].sort((a, b) => programFit(b, g) - programFit(a, g));

export function nextTrainingDay(lastDay: string | null, today: string, daysPerWeek: number) {
  if (!lastDay) return today;
  const due = addDays(lastDay, Math.max(1, Math.floor(7 / daysPerWeek)));
  return due < today ? today : due;
}
