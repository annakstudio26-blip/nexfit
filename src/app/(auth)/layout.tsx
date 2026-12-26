import Link from "next/link";
import { ExerciseDemo } from "@/components/demo";
import { Logo } from "@/components/ui";
const f = (n: string) => `/media/exercises/kettlebell-swing${n}`;
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col p-6 sm:p-10"><Link href="/" aria-label="NEXFIT, start page" className="w-fit"><Logo /></Link><div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div></main>
      <aside aria-hidden className="on-dark hidden bg-charcoal text-paper lg:grid lg:content-center" inert>
        <ExerciseDemo name="Kettlebell swing" className="!rounded-none" demo={{ poster: f(".webp"), videos: [{ src: f(".webm"), type: "video/webm" }, { src: f(".mp4"), type: "video/mp4" }], gif: null, stills: [] }} />
        <p className="display px-12 text-4xl">Connect. Train. Transform.</p>
      </aside>
    </div>
  );
}
