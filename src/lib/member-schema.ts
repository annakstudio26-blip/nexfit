import { z } from "zod";
import { age, minHealthyKg, round, toCm, toKg, type Units } from "@/lib/calc";
import { ACTIVITY, DIETS, EQUIPMENT, GOALS, LEVELS, LOCATIONS, RESTRICTIONS } from "@/lib/labels";

const keys = <T extends Record<string, string>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const num = (msg: string) => z.coerce.number({ error: msg });
export const LISTS = ["equipment", "food_restrictions"];

export const personalFields = {
  unit_system: z.enum(["metric", "imperial"]).default("metric"),
  full_name: z.string("Enter your name.").trim().min(2, "Enter your name.").max(80),
  username: z.string("Choose a username.").trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, "Use 3 to 24 letters, numbers or underscores."),
  date_of_birth: z.iso.date("Enter your date of birth."),
  gender: z.enum(["female", "male", "non_binary", "prefer_not_to_say"]).optional(),
  height: num("Enter your height."), height_in: z.coerce.number().min(0).max(11.9, "Inches go from 0 to 11.").optional(),
};
export const goalFields = {
  goal: z.enum(keys(GOALS), "Choose a goal."), weight: num("Enter your current weight."), target_weight: num("Enter a target weight."),
  level: z.enum(keys(LEVELS), "Choose your level."), experience_months: z.coerce.number().int().min(0).max(720).default(0), location: z.enum(keys(LOCATIONS), "Choose where you train."),
  days_per_week: z.coerce.number({ error: "Choose how many days." }).int().min(1).max(7), session_minutes: z.coerce.number({ error: "Choose a duration." }).int().min(10).max(180),
  equipment: z.array(z.enum(EQUIPMENT)).default([]), activity_level: z.enum(keys(ACTIVITY)).default("light"),
  diet: z.enum(keys(DIETS)).default("none"), food_restrictions: z.array(z.enum(RESTRICTIONS)).default([]), water_goal_ml: z.coerce.number().int().min(500, "Choose between 0.5 and 6 liters.").max(6000, "Choose between 0.5 and 6 liters.").default(2500),
};
export type Fields = Record<string, string>;
export const MIN_AGE = 16;

export function heightCm(height: number, inches: number | undefined, u: Units) { return u === "imperial" ? toCm(height * 12 + (inches ?? 0), u) : round(height); }
export function checkPersonal(v: { date_of_birth: string; height: number; height_in?: number; unit_system: Units }, today: string): Fields {
  const f: Fields = {}, years = age(v.date_of_birth, today), cm = heightCm(v.height, v.height_in, v.unit_system);
  if (years < MIN_AGE) f.date_of_birth = `NEXFIT is for people aged ${MIN_AGE} and over.`;
  if (years > 110) f.date_of_birth = "Check the year of birth.";
  if (cm < 100 || cm > 250) f.height = "Check your height.";
  return f;
}
export function checkGoal(v: { goal: string; weight: number; target_weight: number }, cm: number, u: Units): Fields {
  const f: Fields = {}, kg = toKg(v.weight, u), to = toKg(v.target_weight, u);
  if (kg < 30 || kg > 350) f.weight = "Check your weight.";
  if (to < 30 || to > 350) f.target_weight = "Check your target weight.";
  else if (v.goal === "lose_weight" && to >= kg) f.target_weight = "To lose weight, set a target below your current weight.";
  else if (v.goal === "gain_weight" && to <= kg) f.target_weight = "To gain weight, set a target above your current weight.";
  else if (to < kg && to < minHealthyKg(cm)) f.target_weight = "That target is below the healthy range for your height. Choose a higher one.";
  return f;
}
