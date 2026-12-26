import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
import path from "node:path";
import { HeroStage, MuscleExplorer } from "@/components/landing-hero";
import { LinkButton, Logo, textLink } from "@/components/ui";
import { isConfigured, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";
import { LEVELS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { categories, exercises } from "../../content/exercises";
import { programs } from "../../content/programs";

const hero = ["barbell-deadlift", "pull-up", "kettlebell-swing", "push-up", "barbell-thruster"].map((s) => { const e = exercises.find((x) => x.slug === s)!; return { slug: s, name: e.name, target: e.target, secondary: e.secondary.join(", ") }; });
const groups = categories.map(([slug, name]) => ({ name, items: exercises.filter((e) => e.category === slug).slice(0, 4).map((e) => ({ slug: e.slug, name: e.name, equipment: e.equipment.join(", ") || "No equipment" })) }));
const shot = (n: string) => (existsSync(path.join(process.cwd(), "public/media/site", n)) ? `/media/site/${n}` : null);

/** Photos an administrator has set for this page; the page still works without a database. */
async function sitePhotos() {
  if (!isConfigured) return {};
  try {
    const { data } = await createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }).from("site_images").select("key, path, alt").not("path", "is", null);
    return Object.fromEntries((data ?? []).map((x) => [x.key as string, { src: mediaUrl(x.path as string), alt: x.alt as string }]));
  } catch { return {}; }
}
export const revalidate = 300; // and at once after an administrator changes a photo

export default async function Page() {
  const photos: Record<string, { src: string; alt: string } | undefined> = await sitePhotos(), feed = shot("community.webp"), coachPhoto = photos.landing_hero, communityPhoto = photos.landing_community;
  const workout = shot("workout.webp"), progress = shot("progress.webp");
  return (
    <>
      <div className="on-dark bg-charcoal text-paper">
        <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8"><Logo /><nav aria-label="Main" className="flex items-center gap-2"><a href="#programs" className="mr-4 hidden font-medium hover:underline sm:block">Programs</a><a href="#exercises" className="mr-4 hidden font-medium hover:underline sm:block">Exercises</a><LinkButton href="/login" variant="onDark" size="sm">Log in</LinkButton></nav></header>
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-6 pb-14 sm:px-8 *:min-w-0 lg:grid-cols-[1.25fr_1fr] lg:pt-10 lg:pb-20">
          <div><h1 className="display text-[clamp(2rem,0.55rem+8.6vw,5.75rem)] lg:text-[clamp(3.4rem,5.3vw,5rem)] !leading-[0.94]"><span className="block">CONNECT.</span><span className="block">TRAIN.</span><span className="block">TRANSFORM.</span></h1>
            <p className="mt-6 max-w-[46ch] text-lg text-paper/80">A training plan that fits your week, every exercise shown in motion, and people who notice when you turn up.</p>
            <div className="mt-8 flex flex-wrap gap-3"><LinkButton href="/register" size="lg">Create your account</LinkButton><LinkButton href="#exercises" size="lg" variant="onDark">See the exercises</LinkButton></div></div>
          <HeroStage moves={hero} />
        </section>
      </div>
      <main>
        <section id="exercises" className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><h2 className="display max-w-[18ch] text-4xl sm:text-5xl">See the movement before you load it</h2><p className="mt-4 mb-8 max-w-[60ch] text-lg text-muted">{exercises.length} exercises, each with a looping demonstration that lights up the working muscles, plus steps, common mistakes and safety tips.</p><MuscleExplorer groups={groups} /></section>
        <section className="bg-white"><div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2">
          <div><h2 className="display text-4xl sm:text-5xl">Log a set in one tap</h2><p className="mt-4 max-w-[52ch] text-lg text-muted">Workout mode keeps the demonstration, your target and the rest timer on one screen. Your last weights are filled in, so most sets need a single tap.</p>
            <ul className="mt-6 grid gap-3">{["Rest timer starts when you finish a set", "Pause and pick up where you left off", "History, volume and best lifts saved automatically"].map((t) => <li key={t} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-moss" aria-hidden />{t}</li>)}</ul></div>
          {workout && <Image src={workout} alt="Workout mode on a phone: exercise demonstration, current set and rest timer" width={780} height={1688} className="mx-auto h-auto w-full max-w-[320px] rounded-[32px] border-8 border-ink" />}
        </div></section>
        <section id="programs" className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><h2 className="display text-4xl sm:text-5xl">Ten programs, ranked for you</h2><p className="mt-4 max-w-[60ch] text-lg text-muted">Tell us your goal, experience, equipment and free days. NEXFIT puts the programs you can actually finish at the top.</p>
          <ul className="mt-8 border-t border-ink">{programs.map((p) => <li key={p.slug} className="grid gap-x-6 gap-y-1 border-b border-line py-4 sm:grid-cols-[1.2fr_2fr_1.2fr]"><span className="title text-lg">{p.name}</span><span className="text-muted">{p.objective}</span><span className="num text-muted sm:text-right">{LEVELS[p.level]}, {p.days.length} days a week</span></li>)}</ul></section>
        <section className="bg-white"><div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
          {communityPhoto ? <Image src={communityPhoto.src} alt={communityPhoto.alt} width={1200} height={800} className="aspect-[3/2] w-full rounded-stage object-cover max-lg:order-2" /> : feed && <Image src={feed} alt="Community feed with a shared workout and running challenges" width={1160} height={720} className="h-auto w-full rounded-stage border border-line max-lg:order-2" />}
          <div><h2 className="display text-4xl sm:text-5xl">Train with people who show up</h2><p className="mt-4 max-w-[52ch] text-lg text-muted">Share a finished workout, follow members and enter a new competition every week. Scores come from logged workouts, so everyone plays by the same rules.</p></div>
        </div></section>
        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><div className="grid items-center gap-12 lg:grid-cols-2"><div className={coachPhoto ? "" : "lg:col-span-2"}><h2 className="display text-4xl sm:text-5xl">Ask before you guess</h2><p className="mt-4 max-w-[60ch] text-lg text-muted">The AI coach knows your goal, your level, your equipment and what you lifted last week. Ask for an easier variation, a shorter session or a better breakfast. It gives general guidance and sends health questions to a professional.</p></div>
          {coachPhoto && <Image src={coachPhoto.src} alt={coachPhoto.alt} width={1200} height={800} className="aspect-[3/2] w-full rounded-stage object-cover" />}</div></section>
        <section className="on-dark bg-charcoal text-paper"><div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.3fr]">
          <div><h2 className="display text-4xl sm:text-5xl">Your body data stays yours</h2><p className="mt-4 max-w-[52ch] text-lg text-paper/80">Weight, measurements, food and progress photos are visible to you alone. You decide post by post what the community sees.</p><p className="mt-6"><Link href="/privacy" className="font-semibold text-pistachio underline underline-offset-4">See who can view what</Link></p></div>
          {progress && <Image src={progress} alt="Progress page with a weight chart and goal completion" width={1440} height={900} className="h-auto w-full rounded-stage border border-white/10" />}
        </div></section>
        <section className="on-dark relative isolate overflow-hidden bg-ink text-paper"><Image src="/media/site/gym-photo.webp" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-30" /><div className="mx-auto max-w-7xl px-5 py-28 text-center sm:px-8 sm:py-36"><h2 className="display mx-auto max-w-[16ch] text-4xl sm:text-6xl">Your first session is ready</h2><p className="mx-auto mt-4 max-w-[50ch] text-lg text-paper/85">Answer a few questions and start training today.</p><LinkButton href="/register" size="lg" className="mt-8">Create your account</LinkButton></div></section>
      </main>
      <footer className="border-t border-line"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8"><Logo /><p className="text-sm text-muted">NEXFIT gives general fitness information, not medical advice. <Link href="/privacy" className={textLink}>Privacy</Link></p></div></footer>
    </>
  );
}
