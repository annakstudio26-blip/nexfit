import type { Enums } from "@/lib/database.types";

export const GOALS: Record<Enums<"goal_type">, string> = { lose_weight: "Lose weight", gain_weight: "Gain weight", build_muscle: "Build muscle", endurance: "Improve endurance", general_fitness: "Improve general fitness", recomposition: "Body recomposition" };
export const LEVELS: Record<Enums<"fitness_level">, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
export const LOCATIONS: Record<Enums<"training_location">, string> = { gym: "Gym", home: "Home", outdoor: "Outdoor" };
export const GENDERS = { female: "Female", male: "Male", non_binary: "Non-binary", prefer_not_to_say: "Prefer not to say" } as const;
export const ACTIVITY = { sedentary: "Mostly sitting", light: "On my feet sometimes", moderate: "On my feet most of the day", active: "Physical job or daily training" } as const;
export const DIETS = { none: "No preference", vegetarian: "Vegetarian", vegan: "Vegan", pescatarian: "Pescatarian", keto: "Low carb or keto", mediterranean: "Mediterranean", halal: "Halal", kosher: "Kosher" } as const;
export const RESTRICTIONS = ["Gluten", "Lactose", "Nuts", "Eggs", "Fish and shellfish", "Soy"];
export const EQUIPMENT = ["Barbell", "Bench", "Cable machine", "Dip bars", "Dumbbells", "Jump rope", "Kettlebell", "Machine", "Pull-up bar", "Rowing machine", "Stationary bike", "Treadmill"];
export const MEALS: Record<Enums<"meal_type">, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snacks" };
export const VISIBILITY: Record<Enums<"visibility">, string> = { public: "Everyone on NEXFIT", followers: "Followers only", private: "Only me" };
export const METRICS: Record<Enums<"challenge_metric">, { label: string; unit: string }> = { workouts: { label: "Workouts", unit: "workouts" }, minutes: { label: "Training minutes", unit: "min" }, volume: { label: "Weight lifted", unit: "kg" }, active_days: { label: "Active days", unit: "days" } };

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;
export const target = (x: { reps_min: number | null; reps_max: number | null; hold_seconds: number | null }) =>
  x.hold_seconds ? clock(x.hold_seconds) : x.reps_min === x.reps_max ? `${x.reps_min} reps` : `${x.reps_min}\u2013${x.reps_max} reps`;
export const clock = (s: number) => (s >= 60 && s % 60 === 0 ? `${s / 60} min` : s > 90 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min` : `${s} s`);
export const stopwatch = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(Math.floor(s % 60)).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
export const duration = (s: number) => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };
/** iso: YYYY-MM-DD */
export const shortDate = (iso: string) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
export const longDate = (iso: string) => new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
export function ago(ts: string) {
  const s = (Date.now() - Date.parse(ts)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)} d ago`;
  return shortDate(ts.slice(0, 10));
}
