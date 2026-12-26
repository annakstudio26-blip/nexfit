import Link from "next/link";
import { LinkButton, Tag } from "@/components/ui";
import { LEVELS, plural } from "@/lib/labels";
import { must, requireAdmin } from "@/lib/session";
export default async function Page() {
  const v = await requireAdmin(), list = must(await v.supabase.from("workout_programs").select("id, name, difficulty, duration_weeks, is_published, program_days(id)").is("owner_id", null).order("name"));
  return <><div className="mb-5 flex items-center justify-between gap-3"><p className="text-muted">{plural(list.length, "program")}</p><LinkButton href="/admin/programs/new">New program</LinkButton></div><ul className="border-t border-line">{list.map((p) => <li key={p.id} className="flex items-center gap-4 border-b border-line py-3"><div className="flex-1"><Link href={`/admin/programs/${p.id}`} className="font-semibold hover:underline">{p.name}</Link><p className="text-sm text-muted">{LEVELS[p.difficulty]}, {plural(p.duration_weeks, "week")}, {plural(p.program_days.length, "training day")}</p></div>{!p.is_published && <Tag>Hidden</Tag>}<LinkButton size="sm" variant="outline" href={`/admin/programs/${p.id}`} aria-label={`Edit ${p.name}`}>Edit</LinkButton></li>)}</ul></>;
}
