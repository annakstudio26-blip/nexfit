import { deleteCategory, setImageAlt } from "@/actions/admin";
import { CategoryForm, ImageSlot } from "@/components/admin";
import { ActionButton, ActionForm, Input, Submit } from "@/components/form";
import { Section } from "@/components/ui";
import { must, requireAdmin } from "@/lib/session";
export default async function Page() {
  const v = await requireAdmin(), [site, cats] = await Promise.all([v.supabase.from("site_images").select("*").order("key").then(must), v.supabase.from("exercise_categories").select("*").order("sort").then(must)]);
  return <><h2 className="title text-xl">Site photos</h2><p className="mt-1 mb-4 max-w-[70ch] text-muted">Use photos you own or have a license for. An area without a photo keeps its standard design.</p><ul className="grid gap-8 md:grid-cols-3">{site.map((s) => <li key={s.key}><h3 className="mb-2 font-semibold">{s.description}</h3><ImageSlot where="site" id={s.key} path={s.path} label={s.description} /><ActionForm action={setImageAlt.bind(null, s.key)} className="mt-3 flex items-end gap-2"><Input label="What the photo shows" name="alt" defaultValue={s.alt} className="flex-1" /><Submit variant="outline">Save</Submit></ActionForm></li>)}</ul>
    <Section title="Exercise categories"><ul className="border-t border-line">{cats.map((c) => <li key={c.slug} className="grid gap-4 border-b border-line py-5 md:grid-cols-[12rem_1fr_auto] md:items-start"><ImageSlot where="category" id={c.slug} path={c.image_path} label={c.name} /><CategoryForm c={c} /><ActionButton variant="danger" size="md" className="md:mt-7.5" action={deleteCategory.bind(null, c.slug)} confirm={`Delete the category “${c.name}”?`}>Delete</ActionButton></li>)}</ul><div className="mt-5 max-w-xl"><CategoryForm c={null} /></div></Section></>;
}
