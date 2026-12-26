import { describe, expect, it } from "vitest";
import { age, bmi, formatHeight, fromKg, goalProgress, localDay, nextTrainingDay, nutritionTargets, oneRepMax, rankPrograms, toKg, weekStart, weekStreak, weeklyActivity } from "../src/lib/calc";

describe("units and dates", () => {
  it("round-trips weight", () => { expect(fromKg(toKg(180, "imperial"), "imperial")).toBe(180); expect(toKg(80, "metric")).toBe(80); });
  it("formats height without 12 inches", () => { expect(formatHeight(182.8, "imperial")).toBe("6 ft 0 in"); });
  it("counts birthdays correctly", () => { expect(age("2000-05-10", "2026-05-09")).toBe(25); expect(age("2000-05-10", "2026-05-10")).toBe(26); });
  it("starts weeks on Monday", () => { expect(weekStart("2026-03-01")).toBe("2026-02-23"); expect(weekStart("2026-03-02")).toBe("2026-03-02"); });
  it("uses the member's time zone", () => { expect(localDay("2026-03-02T03:00:00Z", "America/New_York")).toBe("2026-03-01"); });
});
describe("body", () => {
  it("computes BMI", () => { expect(bmi(80, 180)).toBe(24.7); });
  it("measures progress in both directions and clamps", () => {
    expect(goalProgress(90, 85, 80)).toBe(50); expect(goalProgress(60, 63, 66)).toBe(50); expect(goalProgress(90, 95, 80)).toBe(0); expect(goalProgress(90, 78, 80)).toBe(100); expect(goalProgress(70, 70.5, 70)).toBe(100);
  });
});
describe("nutrition", () => {
  const base = { kg: 80, cm: 180, age: 30, gender: "male", activity: "moderate", goal: "general_fitness" } as const;
  it("matches Mifflin-St Jeor", () => { expect(nutritionTargets(base).maintenance).toBe(2760); });
  it("adds up to the calorie target", () => { const t = nutritionTargets({ ...base, goal: "lose_weight" }); expect(t.kcal).toBeLessThan(t.maintenance); expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal)).toBeLessThan(8); });
  it("never prescribes a deficit to minors or underweight members", () => {
    expect(nutritionTargets({ ...base, age: 16, goal: "lose_weight" }).kcal).toBe(nutritionTargets({ ...base, age: 16 }).kcal);
    expect(nutritionTargets({ ...base, kg: 55, goal: "lose_weight" }).kcal).toBe(nutritionTargets({ ...base, kg: 55 }).kcal);
  });
  it("respects the floor", () => { expect(nutritionTargets({ kg: 45, cm: 150, age: 70, gender: "female", activity: "sedentary", goal: "lose_weight" }).kcal).toBeGreaterThanOrEqual(1200); });
});
describe("training", () => {
  const s = (d: string) => ({ completed_at: `${d}T12:00:00Z`, duration_seconds: 1800 });
  it("keeps the streak alive before this week's first workout", () => { expect(weekStreak([s("2026-02-24"), s("2026-02-18")], "2026-03-03", "UTC")).toBe(2); expect(weekStreak([s("2026-02-10")], "2026-03-03", "UTC")).toBe(0); });
  it("buckets by week", () => { expect(weeklyActivity([s("2026-03-02"), s("2026-02-27")], "2026-03-03", "UTC", 2)).toEqual([{ week: "2026-02-23", workouts: 1, minutes: 30 }, { week: "2026-03-02", workouts: 1, minutes: 30 }]); });
  it("estimates one-rep max", () => { expect(oneRepMax(100, 1)).toBe(100); expect(oneRepMax(100, 6)).toBe(120); });
  it("schedules the next session", () => { expect(nextTrainingDay("2026-03-02", "2026-03-02", 3)).toBe("2026-03-04"); expect(nextTrainingDay("2026-02-01", "2026-03-02", 3)).toBe("2026-03-02"); });
  it("recommends programs members can actually do", () => {
    const gym = { name: "gym", goals: ["build_muscle" as const], difficulty: "beginner" as const, location: "gym" as const, equipment: ["Barbell"], days_per_week: 3 };
    const home = { ...gym, name: "home", location: "home" as const, equipment: ["Dumbbells"] };
    const hard = { ...gym, name: "hard", difficulty: "advanced" as const };
    const g = { goal: "build_muscle" as const, level: "beginner" as const, location: "home" as const, equipment: ["Dumbbells"], days_per_week: 3 };
    expect(rankPrograms([hard, gym, home], g)[0].name).toBe("home");
    expect(rankPrograms([hard, home, gym], { ...g, location: "gym" })[0].name).toBe("gym");
  });
});
