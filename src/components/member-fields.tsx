"use client";
import { useState } from "react";
import { age, type Units } from "@/lib/calc";
import { ACTIVITY, DIETS, EQUIPMENT, GENDERS, GOALS, LEVELS, LOCATIONS, RESTRICTIONS } from "@/lib/labels";
import { Choices, Input, Select } from "./form";

export type Defaults = Partial<{ full_name: string; username: string; date_of_birth: string | null; gender: string | null; height: number; height_in: number; weight: number; target_weight: number; goal: string; level: string; experience_months: number; location: string; days_per_week: number; session_minutes: number; equipment: string[]; activity_level: string; diet: string; food_restrictions: string[]; water_goal_ml: number }>;
export const EXPERIENCE = { "0": "I am just starting", "3": "A few months", "12": "About a year", "24": "Two years", "60": "Five years or more" };
const nearest = (n = 0) => Object.keys(EXPERIENCE).reduce((a, b) => (Math.abs(+b - n) < Math.abs(+a - n) ? b : a));

export function UnitChoice({ units, onChange }: { units: Units; onChange: (u: Units) => void }) {
  return <Choices label="Units" name="unit_system" options={{ metric: "Metric (kg, cm)", imperial: "Imperial (lb, ft)" }} value={units} onChange={(v) => onChange(v as Units)} />;
}
export function PersonalFields({ d }: { d: Defaults }) {
  return <><Input label="Full name" name="full_name" autoComplete="name" defaultValue={d.full_name} required /><Input label="Username" name="username" autoCapitalize="none" autoComplete="username" spellCheck={false} defaultValue={d.username} hint="Other members see this. Letters, numbers and underscores." required /></>;
}
export function BodyFields({ d, units, today }: { d: Defaults; units: Units; today: string }) {
  const [dob, setDob] = useState(d.date_of_birth ?? ""), years = dob && dob > "1900" ? age(dob, today) : null;
  return (
    <><Input label="Date of birth" name="date_of_birth" type="date" autoComplete="bday" max={today} value={dob} onChange={(e) => setDob(e.target.value)} hint={years !== null && years > 0 && years < 111 ? `Age ${years}` : "Used to estimate your energy needs."} required />
      <Choices label="Gender (optional)" name="gender" options={GENDERS} defaultValue={d.gender ?? undefined} hint="Only used to make calorie estimates more accurate." />
      {units === "metric" ? <Input key="cm" label="Height" name="height" type="number" suffix="cm" defaultValue={d.height} required />
        : <div key="ft" className="grid grid-cols-2 gap-3"><Input label="Height, feet" name="height" type="number" suffix="ft" defaultValue={d.height} required /><Input label="Inches" name="height_in" type="number" suffix="in" defaultValue={d.height_in} /></div>}</>
  );
}
export function GoalFields({ d, units }: { d: Defaults; units: Units }) {
  const u = units === "metric" ? "kg" : "lb";
  return <><Choices label="Main goal" name="goal" options={GOALS} defaultValue={d.goal} columns="grid gap-2 sm:grid-cols-2" /><div className="grid grid-cols-2 gap-3"><Input label="Current weight" name="weight" type="number" suffix={u} defaultValue={d.weight} required /><Input label="Target weight" name="target_weight" type="number" suffix={u} defaultValue={d.target_weight} hint="To maintain, enter your current weight." required /></div></>;
}
export function TrainingFields({ d }: { d: Defaults }) {
  const [place, setPlace] = useState(d.location ?? "gym");
  return (
    <><Choices label="Fitness level" name="level" options={LEVELS} defaultValue={d.level ?? "beginner"} />
      <Select label="Training experience" name="experience_months" options={EXPERIENCE} defaultValue={nearest(d.experience_months)} />
      <Choices label="Where do you train?" name="location" options={LOCATIONS} value={place} onChange={setPlace} />
      <Choices label="Training days per week" name="days_per_week" options={["1", "2", "3", "4", "5", "6", "7"]} defaultValue={String(d.days_per_week ?? 3)} />
      <Choices label="Time per workout" name="session_minutes" options={{ "20": "20 min", "30": "30 min", "45": "45 min", "60": "60 min", "90": "90 min" }} defaultValue={String(d.session_minutes ?? 45)} />
      <div hidden={place === "gym"}><Choices label="Equipment you have" name="equipment" multiple options={EQUIPMENT} defaultValue={d.equipment ?? []} hint="Leave empty if you only use your body weight." /></div>
      <Select label="A normal day, outside training" name="activity_level" options={ACTIVITY} defaultValue={d.activity_level ?? "light"} /></>
  );
}
export function NutritionFields({ d }: { d: Defaults }) {
  return <><Select label="Dietary preference" name="diet" options={DIETS} defaultValue={d.diet ?? "none"} /><Choices label="Foods you avoid" name="food_restrictions" multiple options={RESTRICTIONS} defaultValue={d.food_restrictions ?? []} /><Choices label="Daily water goal" name="water_goal_ml" options={{ "1500": "1.5 L", "2000": "2 L", "2500": "2.5 L", "3000": "3 L", "3500": "3.5 L", ...(d.water_goal_ml && ![1500, 2000, 2500, 3000, 3500].includes(d.water_goal_ml) ? { [d.water_goal_ml]: `${d.water_goal_ml / 1000} L` } : {}) }} defaultValue={String(d.water_goal_ml ?? 2500)} /></>;
}
