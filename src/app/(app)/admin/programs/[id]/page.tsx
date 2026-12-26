import { notFound } from "next/navigation";
import { z } from "zod";
import { addDay, deleteDay, deleteProgram } from "@/actions/admin";
import { AddExercise, ImageSlot, ProgramForm } from "@/components/admin";
import { ActionButton, ActionForm, Input, Submit } from "@/components/form";
import { Section } from "@/components/ui";
import { WorkoutRows } from "@/components/workout-rows";
import { MEDIA } from "@/lib/queries";
import { must, requireAdmin } from "@/lib/session";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireAdmin(), { id } = await params;
  if (id === "new") return <div className="max-w-3xl"><h2 className="title mb-6 text-2xl">New program</h2><ProgramForm p={null} /><p className="mt-6 text-muted">Create the program first. Then you can add its days, exercises and image.</p></div>;
  if (!z.uuid().safeParse(id).success) notFound();
  const [p, ex] = await Promise.all([v.supabase.from("workout_programs").select(`*, program_days(*, program_exercises(*, exercises(name, slug, ${MEDIA})))`).eq("id", id).is("owner_id", null).maybeSingle(), v.supabase.from("exercises").select("id, name").eq("is_published", true).order("name").then(must)]);
  if (p.error) throw new Error(p.error.message);
  if (!p.data) notFound();
  const { program_days, ...program } = p.data, options = Object.fromEntries(ex.map((e) => [e.id, e.name]));
  return (
    <><h2 className="title mb-6 text-2xl">{program.name}</h2><div className="grid items-start gap-10 *:min-w-0 lg:grid-cols-[2fr_1fr]"><ProgramForm p={program} /><ImageSlot where="program" id={id} path={program.image_path} label={program.name} /></div>
      {[...program_days].sort((a, b) => a.day_index - b.day_index).map((d) => <Section key={d.id} title={d.name} action={<ActionButton variant="danger" action={deleteDay.bind(null, d.id)} confirm={`Delete “${d.name}” and its exercises?`}>Delete day</ActionButton>}><WorkoutRows dayId={d.id} list={[...d.program_exercises].sort((a, b) => a.sort - b.sort || a.id.localeCompare(b.id))} /><AddExercise dayId={d.id} exercises={options} /></Section>)}
      <Section title="Add a training day"><ActionForm action={addDay.bind(null, id)} noValidate resetOnDone className="flex items-end gap-3"><Input label="Name of the day" name="name" placeholder="Upper body" className="w-72" /><Submit variant="dark">Add day</Submit></ActionForm></Section>
      <ActionButton className="mt-12" variant="danger" action={deleteProgram.bind(null, id)} confirm={`Delete “${program.name}”? Members following it lose the plan; their history stays.`}>Delete program</ActionButton></>
  );
}
