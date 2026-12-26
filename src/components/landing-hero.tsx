"use client";
import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";
import { ExerciseDemo } from "./demo";

export type HeroMove = { slug: string; name: string; target: string; secondary: string };
/** The product's core promise, live: pick a movement and watch which muscles do the work. */
export function HeroStage({ moves }: { moves: HeroMove[] }) {
  const [i, setI] = useState(0), m = moves[i], f = `/media/exercises/${m.slug}`;
  return (
    <div>
      <ExerciseDemo key={m.slug} name={m.name} priority className="!rounded-none lg:!aspect-[5/4]" demo={{ poster: `${f}.webp`, videos: [{ src: `${f}.webm`, type: "video/webm" }, { src: `${f}.mp4`, type: "video/mp4" }], gif: null, stills: [] }} />
      <p aria-live="polite" className="mt-3 flex flex-wrap items-baseline gap-x-3 px-1"><span className="title text-lg">{m.name}</span><span className="text-paper/70"><span className="mr-1.5 inline-block size-2.5 rounded-full bg-pistachio" aria-hidden />{m.target}</span></p>
      <div className="mt-4 grid grid-cols-5 gap-2" role="group" aria-label="Choose a movement">{moves.map((x, k) => (
        <button key={x.slug} type="button" aria-pressed={k === i} aria-label={x.name} onClick={() => setI(k)} className={clsx("relative aspect-[4/3] overflow-hidden rounded-control border-2 transition-colors", k === i ? "border-pistachio" : "border-transparent hover:border-white/40")}><Image src={`/media/exercises/${x.slug}.webp`} alt="" fill sizes="120px" className="object-cover" /></button>))}</div>
    </div>
  );
}
export function MuscleExplorer({ groups }: { groups: { name: string; items: { slug: string; name: string; equipment: string }[] }[] }) {
  const [g, setG] = useState(0);
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Muscle group">{groups.map((x, i) => <button key={x.name} type="button" aria-pressed={i === g} onClick={() => setG(i)} className={clsx("min-h-11 rounded-control border px-4 font-semibold", i === g ? "border-ink bg-ink text-paper" : "border-[#b9beb3] bg-white hover:border-ink")}>{x.name}</button>)}</div>
      <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">{groups[g].items.map((x) => <li key={x.slug}><ExerciseDemo name={x.name} className="!rounded-[14px]" demo={{ poster: `/media/exercises/${x.slug}.webp`, videos: [{ src: `/media/exercises/${x.slug}.webm`, type: "video/webm" }, { src: `/media/exercises/${x.slug}.mp4`, type: "video/mp4" }], gif: null, stills: [] }} /><p className="mt-2 font-semibold">{x.name}</p><p className="text-sm text-muted">{x.equipment}</p></li>)}</ul>
    </div>
  );
}
