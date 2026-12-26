import Image from "next/image";
import Link from "next/link";
import type { Tables } from "@/lib/database.types";
import { LEVELS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { Tag } from "./ui";
export function ProgramCard({ p, best, priority }: { p: Tables<"workout_programs">; best?: boolean; priority?: boolean }) {
  return (
    <Link href={`/workouts/programs/${p.slug}`} className="group block">
      <div className="relative aspect-[2/1] overflow-hidden rounded-[14px] bg-charcoal">{p.image_path && <Image src={mediaUrl(p.image_path)} alt="" fill sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" priority={priority} />}{best && <span className="absolute top-3 left-3"><Tag tone="green">Best match for you</Tag></span>}</div>
      <h3 className="title mt-3 text-lg group-hover:underline">{p.name}</h3><p className="text-muted">{p.objective}</p><p className="num mt-1 text-sm">{LEVELS[p.difficulty]}, {p.duration_weeks} weeks, {p.days_per_week} days a week</p></Link>
  );
}
