import { notFound } from "next/navigation";
import { z } from "zod";
import { deleteExercise } from "@/actions/admin";
import { ExerciseForm, MediaManager } from "@/components/admin";
import { ActionButton } from "@/components/form";
import { LinkButton, Section } from "@/components/ui";
import { must, requireAdmin } from "@/lib/session";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireAdmin(), { id } = await params, fresh = id === "new"; if (!fresh && !z.uuid().safeParse(id).success) notFound();
  const [cats, ex] = await Promise.all([v.supabase.from("exercise_categories").select("slug, name").order("sort").then(must), fresh ? null : v.supabase.from("exercises").select("*, exercise_media(*)").eq("id", id).maybeSingle()]);
  if (ex?.error) throw new Error(ex.error.message);
  if (!fresh && !ex?.data) notFound();
  const { exercise_media: media, ...e } = ex?.data ?? { exercise_media: [] };
  return (
    <div className="max-w-3xl"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h2 className="title text-2xl">{fresh ? "New exercise" : ex!.data!.name}</h2>{!fresh && <LinkButton variant="outline" href={`/workouts/exercises/${ex!.data!.slug}`}>View as a member</LinkButton>}</div>
      <ExerciseForm e={fresh ? null : (e as Parameters<typeof ExerciseForm>[0]["e"])} categories={Object.fromEntries(cats.map((c) => [c.slug, c.name]))} />
      {fresh ? <p className="mt-6 text-muted">Create the exercise first. Then you can upload its thumbnail and animated demonstration.</p> : <><Section title="Images and demonstration" id="media"><MediaManager exerciseId={id} media={media} /></Section><ActionButton className="mt-12" variant="danger" action={deleteExercise.bind(null, id)} confirm="Delete this exercise and its files?">Delete exercise</ActionButton></>}</div>
  );
}
