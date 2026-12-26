"use client";
import clsx from "clsx";
import { Heart, Search, SearchX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useOptimistic, useState, useTransition } from "react";
import { toggleFavorite } from "@/actions/workouts";
import { LEVELS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import type { LibraryExercise } from "@/lib/queries";
import { Thumb } from "./demo";
import { toast } from "./form";
import { btn, Empty } from "./ui";

export function FavoriteButton({ id, on, name, full }: { id: string; on: boolean; name: string; full?: boolean }) {
  const [fav, set] = useOptimistic(on), [, start] = useTransition();
  return <button type="button" aria-pressed={fav} aria-label={full ? undefined : `Save ${name}`} onClick={() => start(async () => { set(!fav); const r = await toggleFavorite(id, !fav); if (r.error) toast(r.error, true); })} className={full ? btn("outline") : "grid size-11 place-items-center rounded-full bg-ink/75 text-paper hover:bg-ink"}><Heart className={clsx("size-5", fav && "fill-pistachio text-pistachio", full && fav && "!fill-moss !text-moss")} aria-hidden />{full && (fav ? "Saved" : "Save")}</button>;
}
export function Library({ exercises, categories, equipment, initial }: { exercises: LibraryExercise[]; categories: { slug: string; name: string; image_path: string | null }[]; equipment: string[]; initial?: string }) {
  const [q, setQ] = useState(""), [cat, setCat] = useState(initial ?? ""), [kit, setKit] = useState(""), [level, setLevel] = useState(""), [saved, setSaved] = useState(false);
  const term = useDeferredValue(q.trim().toLowerCase());
  const shown = exercises.filter((e) => (!cat || e.category_slug === cat) && (!kit || (kit === "none" ? !e.equipment.length : e.equipment.includes(kit))) && (!level || e.difficulty === level) && (!saved || e.favorite) && (!term || `${e.name} ${e.target_muscle} ${e.equipment.join(" ")}`.toLowerCase().includes(term)));
  const photo = categories.find((c) => c.slug === cat)?.image_path;
  const clear = () => { setQ(""); setCat(""); setKit(""); setLevel(""); setSaved(false); };
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative"><Search className="absolute top-3.5 left-3.5 size-5 text-muted" aria-hidden /><input type="search" aria-label="Search exercises" placeholder="Search by name, muscle or equipment" value={q} onChange={(e) => setQ(e.target.value)} className="field !pl-11" /></div>
        <select aria-label="Equipment" value={kit} onChange={(e) => setKit(e.target.value)} className="field sm:!w-auto"><option value="">All equipment</option><option value="none">No equipment</option>{equipment.map((x) => <option key={x}>{x}</option>)}</select>
        <select aria-label="Difficulty" value={level} onChange={(e) => setLevel(e.target.value)} className="field sm:!w-auto"><option value="">All levels</option>{Object.entries(LEVELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button type="button" aria-pressed={saved} onClick={() => setSaved(!saved)} className={btn(saved ? "dark" : "outline")}><Heart className={clsx("size-4", saved && "fill-pistachio text-pistachio")} aria-hidden />Saved</button>
      </div>
      <div role="group" aria-label="Muscle group" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">{[{ slug: "", name: "All" }, ...categories].map((c) => <button key={c.slug} type="button" aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)} className={clsx("min-h-10 shrink-0 rounded-control border px-3.5 font-semibold", cat === c.slug ? "border-ink bg-ink text-paper" : "border-[#b9beb3] bg-white hover:border-ink")}>{c.name}</button>)}</div>
      {photo && <div className="relative mt-4 aspect-[5/2] overflow-hidden rounded-stage bg-charcoal sm:aspect-[5/1]"><Image src={mediaUrl(photo)} alt="" fill sizes="(min-width: 1024px) 1100px, 100vw" className="object-cover" /></div>}
      <p role="status" className="num mt-5 mb-3 text-muted">{shown.length} {shown.length === 1 ? "exercise" : "exercises"}</p>
      {shown.length ? <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-4">{shown.map((e) => (
        <li key={e.id} className="relative [content-visibility:auto] [contain-intrinsic-size:auto_240px]"><Link href={`/workouts/exercises/${e.slug}`} className="group block"><Thumb demo={e.demo} name={e.name} /><p className="mt-2.5 font-semibold group-hover:underline">{e.name}</p><p className="text-sm text-muted">{e.target_muscle}. {e.equipment.join(", ") || "No equipment"}</p></Link><div className="absolute top-2 right-2"><FavoriteButton id={e.id} on={e.favorite} name={e.name} /></div></li>))}</ul>
        : <Empty icon={SearchX} title={saved && !exercises.some((e) => e.favorite) ? "No saved exercises yet" : "No exercise matches these filters"} action={<button type="button" className={btn("dark")} onClick={clear}>Clear filters</button>}>{saved ? "Tap the heart on an exercise to keep it here." : "Try another muscle group or remove the equipment filter."}</Empty>}
    </>
  );
}
