import { Library } from "@/components/library";
import { PageHeader } from "@/components/ui";
import { WorkoutTabs } from "@/components/workout-tabs";
import { getExercises } from "@/lib/queries";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Exercises" };
export default async function Page({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const v = await requireViewer(), [{ group }, exercises, categories] = await Promise.all([searchParams, getExercises(v), v.supabase.from("exercise_categories").select("slug, name, image_path").order("sort").then(must)]);
  return <><PageHeader title="Workouts" /><WorkoutTabs /><Library key={group} exercises={exercises} categories={categories} equipment={[...new Set(exercises.flatMap((e) => e.equipment))].sort()} initial={group} /></>;
}
