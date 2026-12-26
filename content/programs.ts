/** NEXFIT programs. Each line: exercise slug, sets, reps "8-12" or hold "40s", rest seconds. */
type Goal = "lose_weight" | "gain_weight" | "build_muscle" | "endurance" | "general_fitness" | "recomposition";
export type ProgramSeed = {
  slug: string; name: string; objective: string; description: string; goals: Goal[]; level: "beginner" | "intermediate" | "advanced";
  location: "gym" | "home" | "outdoor"; weeks: number; days: { name: string; work: string[] }[];
};
export const programs: ProgramSeed[] = [
  { slug: "beginner-full-body", name: "Beginner full body", objective: "Learn the main lifts and build a base", goals: ["general_fitness", "build_muscle", "recomposition"], level: "beginner", location: "gym", weeks: 8,
    description: "Three full-body sessions a week with a day off between each. Add a little weight whenever you reach the top of the rep range on every set.",
    days: [
      { name: "Full body A", work: ["goblet-squat 3 10-12 75", "lat-pulldown 3 10-12 75", "incline-push-up 3 10-15 60", "seated-cable-row 3 10-12 75", "plank 3 30s 45"] },
      { name: "Full body B", work: ["leg-press 3 10-12 90", "push-up 3 6-12 75", "one-arm-dumbbell-row 3 10-12 60", "lateral-raise 2 12-15 60", "dead-bug 3 8-10 45"] },
      { name: "Full body C", work: ["reverse-lunge 3 8-10 75", "lat-pulldown 3 10-12 75", "glute-bridge 3 12-15 45", "hammer-curl 2 10-12 60", "triceps-pushdown 2 12-15 60"] },
    ] },
  { slug: "muscle-building", name: "Muscle building", objective: "Add lean muscle with moderate weights and steady volume", goals: ["build_muscle", "gain_weight"], level: "intermediate", location: "gym", weeks: 10,
    description: "Four days built around one big lift and focused accessory work. Finish most sets with one to three reps left in the tank.",
    days: [
      { name: "Chest and triceps", work: ["barbell-bench-press 4 6-10 120", "incline-dumbbell-press 3 8-12 90", "standing-cable-fly 3 12-15 60", "triceps-pushdown 3 10-12 60", "overhead-triceps-extension 3 10-12 60"] },
      { name: "Back and biceps", work: ["bent-over-row 4 8-10 90", "lat-pulldown 3 10-12 75", "seated-cable-row 3 10-12 75", "barbell-curl 3 8-12 75", "hammer-curl 3 10-12 60"] },
      { name: "Legs and glutes", work: ["barbell-back-squat 4 6-10 150", "romanian-deadlift 3 8-10 120", "leg-extension 3 12-15 60", "barbell-hip-thrust 3 8-12 90", "standing-calf-raise 4 12-15 45"] },
      { name: "Shoulders and arms", work: ["overhead-press 4 6-10 120", "lateral-raise 4 12-15 60", "face-pull 3 12-15 60", "incline-dumbbell-curl 3 8-12 75", "skull-crusher 3 8-12 75"] },
    ] },
  { slug: "weight-loss", name: "Weight loss", objective: "Burn energy while keeping muscle", goals: ["lose_weight", "recomposition"], level: "beginner", location: "gym", weeks: 8,
    description: "Strength work keeps the muscle you have; short conditioning finishers raise your weekly activity. Pair it with a moderate calorie deficit.",
    days: [
      { name: "Strength and row", work: ["goblet-squat 3 12-15 60", "push-up 3 8-12 60", "seated-cable-row 3 12-15 60", "plank 3 30s 45", "rowing-machine 1 600s 60"] },
      { name: "Conditioning", work: ["stationary-bike 1 1200s 60", "glute-bridge 3 15-20 45", "mountain-climber 4 20s 40", "dead-bug 3 8-12 45"] },
      { name: "Strength and intervals", work: ["reverse-lunge 3 10-12 60", "lat-pulldown 3 12-15 60", "dumbbell-step-up 3 10-12 60", "lateral-raise 2 12-15 45", "jumping-jack 4 30s 30"] },
      { name: "Steady cardio", work: ["treadmill-run 1 1500s 60", "crunch 3 12-20 45", "wall-sit 3 30s 45"] },
    ] },
  { slug: "push-pull-legs", name: "Push pull legs", objective: "High weekly volume, organized by movement", goals: ["build_muscle", "gain_weight"], level: "intermediate", location: "gym", weeks: 12,
    description: "Six sessions a week that repeat push, pull and legs twice. The first round is heavier, the second uses higher reps.",
    days: [
      { name: "Push, heavy", work: ["barbell-bench-press 4 5-8 150", "overhead-press 3 6-8 120", "incline-dumbbell-press 3 8-10 90", "triceps-pushdown 3 10-12 60"] },
      { name: "Pull, heavy", work: ["barbell-deadlift 3 4-6 180", "pull-up 4 5-8 120", "bent-over-row 3 8-10 90", "barbell-curl 3 8-10 75"] },
      { name: "Legs, heavy", work: ["barbell-back-squat 4 5-8 150", "romanian-deadlift 3 8-10 120", "leg-press 3 10-12 90", "standing-calf-raise 4 10-15 45"] },
      { name: "Push, volume", work: ["incline-dumbbell-press 4 10-12 75", "standing-cable-fly 3 12-15 60", "lateral-raise 4 12-15 60", "overhead-triceps-extension 3 12-15 60"] },
      { name: "Pull, volume", work: ["lat-pulldown 4 10-12 75", "seated-cable-row 3 12-15 60", "face-pull 3 15-20 60", "incline-dumbbell-curl 3 10-12 60"] },
      { name: "Legs, volume", work: ["bulgarian-split-squat 3 8-12 90", "barbell-hip-thrust 4 10-12 90", "leg-extension 3 12-15 60", "hanging-leg-raise 3 8-12 75"] },
    ] },
  { slug: "upper-lower-split", name: "Upper / lower split", objective: "Balance strength and size in four days", goals: ["build_muscle", "recomposition", "general_fitness"], level: "intermediate", location: "gym", weeks: 10,
    description: "Two upper and two lower sessions, so every muscle is trained twice a week with room to recover.",
    days: [
      { name: "Upper A", work: ["barbell-bench-press 4 6-8 120", "bent-over-row 4 6-10 120", "overhead-press 3 8-10 90", "lat-pulldown 3 10-12 75", "hammer-curl 2 10-12 60"] },
      { name: "Lower A", work: ["barbell-back-squat 4 6-8 150", "romanian-deadlift 3 8-10 120", "reverse-lunge 3 10-12 75", "plank 3 45s 45"] },
      { name: "Upper B", work: ["incline-dumbbell-press 4 8-12 90", "seated-cable-row 4 10-12 75", "lateral-raise 3 12-15 60", "face-pull 3 12-15 60", "triceps-pushdown 3 10-12 60"] },
      { name: "Lower B", work: ["leg-press 4 10-12 90", "barbell-hip-thrust 4 8-12 90", "leg-extension 3 12-15 60", "standing-calf-raise 4 12-15 45", "lying-leg-raise 3 10-15 60"] },
    ] },
  { slug: "strength-training", name: "Strength training", objective: "Raise your squat, bench, deadlift and press", goals: ["build_muscle", "gain_weight"], level: "intermediate", location: "gym", weeks: 12,
    description: "Low reps, long rests and small weekly weight increases. Keep every rep clean; stop a set when the bar speed drops sharply.",
    days: [
      { name: "Squat focus", work: ["barbell-back-squat 5 5-5 180", "barbell-bench-press 3 6-8 120", "bent-over-row 3 6-8 120", "plank 3 45s 60"] },
      { name: "Bench focus", work: ["barbell-bench-press 5 5-5 180", "overhead-press 3 6-8 120", "pull-up 4 4-8 120", "skull-crusher 3 8-10 75"] },
      { name: "Deadlift focus", work: ["barbell-deadlift 5 3-5 180", "bulgarian-split-squat 3 6-8 120", "seated-cable-row 3 8-10 90", "farmers-carry 3 40s 75"] },
    ] },
  { slug: "home-workout", name: "Home workout", objective: "Full-body results with a pair of dumbbells", goals: ["general_fitness", "build_muscle", "lose_weight", "recomposition"], level: "beginner", location: "home", weeks: 8,
    description: "Everything here works in a living room with dumbbells and a sturdy step or chair.",
    days: [
      { name: "Lower body and core", work: ["goblet-squat 4 10-15 60", "reverse-lunge 3 8-12 60", "glute-bridge 3 15-20 45", "standing-calf-raise 3 15-20 45", "dead-bug 3 8-12 45"] },
      { name: "Upper body", work: ["push-up 4 6-15 60", "lateral-raise 3 12-15 45", "hammer-curl 3 10-12 60", "overhead-triceps-extension 3 10-12 60", "front-raise 2 10-12 60"] },
      { name: "Full-body circuit", work: ["dumbbell-step-up 3 10-12 45", "incline-push-up 3 10-15 45", "farmers-carry 3 40s 60", "mountain-climber 3 30s 30", "plank 3 40s 45"] },
    ] },
  { slug: "no-equipment-workout", name: "No equipment workout", objective: "Get fit anywhere with body weight only", goals: ["general_fitness", "lose_weight", "endurance"], level: "beginner", location: "outdoor", weeks: 6,
    description: "Short sessions for a park, hotel room or living room. Slow the lowering phase down when the reps become easy.",
    days: [
      { name: "Strength circuit", work: ["bodyweight-squat 4 15-20 45", "push-up 4 6-15 60", "glute-bridge 3 15-20 45", "plank 3 40s 45"] },
      { name: "Cardio circuit", work: ["jumping-jack 4 45s 30", "high-knees 4 30s 30", "mountain-climber 4 30s 30", "wall-sit 3 40s 45"] },
      { name: "Core and control", work: ["donkey-kick 3 12-15 45", "pike-push-up 3 6-10 75", "lying-leg-raise 3 8-15 60", "dead-bug 3 8-12 45", "burpee 3 6-10 75"] },
    ] },
  { slug: "cardio-endurance", name: "Cardio and endurance", objective: "Build a stronger engine week by week", goals: ["endurance", "general_fitness", "lose_weight"], level: "beginner", location: "gym", weeks: 8,
    description: "Two steady sessions, one interval day and one strength day that supports your joints. Keep the steady days easy enough to talk.",
    days: [
      { name: "Easy run", work: ["treadmill-run 1 1800s 60", "standing-calf-raise 3 15-20 45"] },
      { name: "Intervals", work: ["jump-rope 6 60s 60", "high-knees 4 30s 45", "burpee 3 6-10 75"] },
      { name: "Support strength", work: ["goblet-squat 3 12-15 60", "seated-cable-row 3 12-15 60", "glute-bridge 3 15-20 45", "plank 3 45s 45"] },
      { name: "Long easy session", work: ["stationary-bike 1 1800s 90", "rowing-machine 1 600s 60"] },
    ] },
  { slug: "advanced-training", name: "Advanced training", objective: "Heavy lifts, hard conditioning, five days a week", goals: ["build_muscle", "recomposition", "endurance"], level: "advanced", location: "gym", weeks: 12,
    description: "For lifters with at least two years of consistent training. Take a lighter week every fourth week.",
    days: [
      { name: "Lower strength", work: ["barbell-back-squat 5 3-5 180", "barbell-deadlift 3 3-5 180", "bulgarian-split-squat 3 8-10 90", "hanging-leg-raise 4 10-12 75"] },
      { name: "Upper strength", work: ["barbell-bench-press 5 3-5 180", "pull-up 5 5-8 120", "overhead-press 4 5-6 150", "chest-dip 3 8-12 90"] },
      { name: "Conditioning", work: ["kettlebell-swing 5 15-20 60", "barbell-thruster 4 6-10 120", "burpee 4 10-12 60", "rowing-machine 1 900s 60"] },
      { name: "Lower volume", work: ["romanian-deadlift 4 8-10 120", "barbell-hip-thrust 4 8-12 90", "leg-press 4 12-15 90", "standing-calf-raise 5 12-15 45"] },
      { name: "Upper volume", work: ["incline-dumbbell-press 4 8-12 90", "bent-over-row 4 8-12 90", "lateral-raise 4 12-15 45", "chin-up 3 6-10 120", "skull-crusher 3 10-12 60"] },
    ] },
];
/** Approximate values for common servings; labelled as estimates in the app. */
export const foods: [string, string, number, number, number, number][] = [
  ["Oats, dry", "50 g", 190, 6.5, 33, 3.5], ["Greek yogurt, plain 2%", "200 g", 146, 20, 8, 4], ["Egg, whole", "1 large (50 g)", 72, 6.3, 0.4, 4.8], ["Whole wheat bread", "1 slice (40 g)", 100, 5, 17, 1.4],
  ["Banana", "1 medium (118 g)", 105, 1.3, 27, 0.4], ["Apple", "1 medium (180 g)", 94, 0.5, 25, 0.3], ["Blueberries", "100 g", 57, 0.7, 14.5, 0.3], ["Avocado", "1/2 fruit (100 g)", 160, 2, 8.5, 14.7],
  ["Chicken breast, cooked", "150 g", 248, 46.5, 0, 5.4], ["Salmon, cooked", "150 g", 309, 33, 0, 18.5], ["Tuna in water, drained", "100 g", 116, 26, 0, 0.8], ["Lean ground beef 90%, cooked", "120 g", 260, 31, 0, 14],
  ["Tofu, firm", "150 g", 216, 26, 4, 13], ["Lentils, cooked", "200 g", 232, 18, 40, 0.8], ["Chickpeas, cooked", "150 g", 246, 13.3, 41, 3.9], ["White rice, cooked", "200 g", 260, 5.4, 56, 0.6],
  ["Brown rice, cooked", "200 g", 246, 5.5, 51, 2], ["Pasta, cooked", "200 g", 316, 11.6, 62, 1.9], ["Potato, boiled", "250 g", 218, 4.7, 50, 0.3], ["Sweet potato, baked", "200 g", 180, 4, 41, 0.3],
  ["Quinoa, cooked", "185 g", 222, 8, 39, 3.6], ["Broccoli, cooked", "150 g", 53, 3.6, 10.8, 0.6], ["Mixed salad", "150 g", 30, 2, 5.5, 0.4], ["Olive oil", "1 tbsp (14 g)", 119, 0, 0, 13.5],
  ["Almonds", "30 g", 174, 6.4, 6.5, 15], ["Peanut butter", "1 tbsp (16 g)", 94, 3.6, 3.5, 8], ["Milk, 2%", "250 ml", 125, 8.3, 12, 5], ["Whey protein", "1 scoop (30 g)", 120, 24, 3, 1.5],
  ["Cottage cheese, low fat", "150 g", 123, 17, 6.5, 3.4], ["Dark chocolate 70%", "20 g", 120, 1.6, 9, 8.5],
];
