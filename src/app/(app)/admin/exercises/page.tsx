import { Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { btn, LinkButton, Tag } from "@/components/ui";
import { plural } from "@/lib/labels";
import { toDemo } from "@/lib/media";
import { MEDIA } from "@/lib/queries";
import { must, requireAdmin } from "@/lib/session";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const v = await requireAdmin(), q = ((await searchParams).q ?? "").trim().toLowerCase(), all = must(await v.supabase.from("exercises").select(`id, name, target_muscle, is_published, exercise_categories(name), ${MEDIA}`).order("name")), list = all.filter((e) => `${e.name} ${e.target_muscle} ${e.exercise_categories.name}`.toLowerCase().includes(q));
  return (
    <><div className="mb-5 flex flex-wrap justify-between gap-3"><form role="search" className="flex max-w-xl flex-1 gap-2"><div className="relative flex-1"><Search className="absolute top-3.5 left-3.5 size-5 text-muted" aria-hidden /><input name="q" type="search" defaultValue={q} aria-label="Search exercises" placeholder="Name, muscle or category" className="field !pl-11" /></div><button className={btn("dark")}>Search</button></form><LinkButton href="/admin/exercises/new">New exercise</LinkButton></div>
      <p className="mb-2 text-muted">{plural(list.length, "exercise")}</p><ul className="border-t border-line">{list.map((e) => { const d = toDemo(e.exercise_media); return <li key={e.id} className="flex items-center gap-4 border-b border-line py-2.5"><div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg bg-charcoal">{d.poster && <Image src={d.poster} alt="" fill sizes="80px" className="object-cover" unoptimized={d.poster.startsWith("/")} />}</div><div className="min-w-0 flex-1"><Link href={`/admin/exercises/${e.id}`} className="font-semibold hover:underline">{e.name}</Link><p className="text-sm text-muted">{e.exercise_categories.name}, {e.target_muscle}</p></div>{!d.videos.length && !d.gif && <Tag tone="danger">No demo</Tag>}{!e.is_published && <Tag>Hidden</Tag>}<LinkButton size="sm" variant="outline" href={`/admin/exercises/${e.id}`} aria-label={`Edit ${e.name}`}>Edit</LinkButton></li>; })}</ul></>
  );
}
