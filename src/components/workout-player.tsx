"use client";
import clsx from "clsx";
import { Check, ChevronLeft, ChevronRight, LoaderCircle, Minus, Pause, Play, Plus, SkipForward, Timer, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { discardWorkout, finishWorkout, pauseWorkout, saveSet } from "@/actions/workouts";
import { weightUnit, type Units } from "@/lib/calc";
import { clock, stopwatch, target } from "@/lib/labels";
import type { Demo } from "@/lib/media";
import { ExerciseDemo } from "./demo";
import { toast } from "./form";
import { btn, Meter } from "./ui";

type PSet = { id: string; n: number; min: number | null; max: number | null; hold: number | null; rest: number; reps: number | null; seconds: number | null; weight: number | null; done: boolean };
export type PlayerExercise = { order: number; name: string; target: string; steps: string[]; loaded: boolean; demo: Demo; last: { reps: number | null; weight: number | null } | null; sets: PSet[] };

/** Re-renders four times a second while something is counting. */
function useNow(active: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now()), first = setTimeout(tick, 0), t = active ? setInterval(tick, 250) : undefined;
    return () => { clearTimeout(first); clearInterval(t); };
  }, [active]);
  return now;
}
const buzz = () => { try { navigator.vibrate?.([120, 60, 120]); } catch {} };

function Stepper({ label, value, step, onChange, suffix, max }: { label: string; value: number; step: number; onChange: (n: number) => void; suffix?: string; max: number }) {
  const [text, setText] = useState<string | null>(null), set = (n: number) => { setText(null); onChange(Math.min(max, Math.max(0, Math.round(n * 100) / 100))); };
  const b = "grid size-14 shrink-0 place-items-center rounded-control bg-white/10 hover:bg-white/20";
  return (
    <div><span className="mb-1.5 block text-sm text-paper/75">{label}</span><div className="flex items-center gap-2"><button type="button" className={b} aria-label={`Less ${label.toLowerCase()}`} onClick={() => set(value - step)}><Minus className="size-5" aria-hidden /></button>
      <div className="relative min-w-0 flex-1"><input aria-label={label} inputMode="decimal" value={text ?? String(value)} onFocus={(e) => e.target.select()} onChange={(e) => { setText(e.target.value); const n = Number(e.target.value.replace(",", ".")); if (e.target.value && Number.isFinite(n)) onChange(Math.min(max, Math.max(0, n))); }} onBlur={() => setText(null)} className="num h-14 w-full rounded-control border border-white/20 bg-transparent text-center text-3xl font-bold" />{suffix && <span className="pointer-events-none absolute right-2 bottom-1 text-xs text-paper/60">{suffix}</span>}</div>
      <button type="button" className={b} aria-label={`More ${label.toLowerCase()}`} onClick={() => set(value + step)}><Plus className="size-5" aria-hidden /></button></div></div>
  );
}

export function WorkoutPlayer({ id, name, startedAt, pausedAt, pausedSeconds, units, exercises: initial }: { id: string; name: string; startedAt: string; pausedAt: string | null; pausedSeconds: number; units: Units; exercises: PlayerExercise[] }) {
  const [list, setList] = useState(initial), firstOpen = initial.findIndex((e) => e.sets.some((s) => !s.done));
  const [at, setAt] = useState(firstOpen < 0 ? initial.length - 1 : firstOpen), [draft, setDraft] = useState<{ reps?: number; weight?: number }>({});
  const [rest, setRest] = useState<{ end: number; total: number } | null>(null), [hold, setHold] = useState<{ start: number } | null>(null), [busy, start] = useTransition(), [saving, setSaving] = useState(false);
  const paused = Boolean(pausedAt), now = useNow(!paused);
  const ex = list[at], cur = ex.sets.find((s) => !s.done), all = list.flatMap((e) => e.sets), done = all.filter((s) => s.done).length, next = list.slice(at + 1).find((e) => e.sets.some((s) => !s.done)) ?? list.find((e, i) => i !== at && e.sets.some((s) => !s.done));
  const prevSet = [...ex.sets].reverse().find((s) => s.done), unit = weightUnit(units), inc = units === "metric" ? 2.5 : 5;
  const reps = draft.reps ?? cur?.max ?? 0, weight = draft.weight ?? prevSet?.weight ?? ex.last?.weight ?? 0;
  const elapsed = now === null ? null : Math.max(0, ((pausedAt ? Date.parse(pausedAt) : now) - Date.parse(startedAt)) / 1000 - pausedSeconds);
  const restLeft = rest && now ? Math.ceil((rest.end - now) / 1000) : 0, held = hold && now ? Math.floor((now - hold.start) / 1000) : 0;

  useEffect(() => { if (!rest) return; const t = setTimeout(() => { buzz(); setRest(null); }, Math.max(0, rest.end - Date.now())); return () => clearTimeout(t); }, [rest]);
  // keep the screen on during a session where the browser supports it
  useEffect(() => {
    if (paused) return; let lock: { release: () => Promise<void> } | undefined, gone = false;
    const ask = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {}); };
    ask(); document.addEventListener("visibilitychange", ask);
    return () => { gone = true; document.removeEventListener("visibilitychange", ask); void lock?.release().catch(() => {}); };
  }, [paused]);

  const patch = (setId: string, p: Partial<PSet>) => setList((l) => l.map((e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...p } : s)) })));
  async function complete(s: PSet, seconds?: number) {
    setSaving(true);
    const p = s.hold ? { seconds: seconds ?? s.hold, reps: null, weight: ex.loaded ? weight || null : null } : { reps, seconds: null, weight: ex.loaded || weight ? weight : null };
    const r = await saveSet(s.id, { ...p, done: true }).catch(() => ({ error: "The set was not saved. Check your connection and tap again." }) as { error?: string });
    setSaving(false);
    if (r.error) { toast(r.error, true); return; }
    patch(s.id, { ...p, done: true }); setHold(null); setDraft({});
    const left = ex.sets.filter((x) => !x.done && x.id !== s.id).length, more = done + 1 < all.length;
    if (more && s.rest) setRest({ end: Date.now() + s.rest * 1000, total: s.rest });
    if (!left && more) { const i = list.findIndex((e, k) => k > at && e.sets.some((x) => !x.done)), j = i >= 0 ? i : list.findIndex((e, k) => k !== at && e.sets.some((x) => !x.done)); if (j >= 0) setAt(j); }
  }
  const complete_ = useRef(complete); useEffect(() => { complete_.current = complete; });
  useEffect(() => { if (!hold || !cur?.hold) return; const s = cur, t = setTimeout(() => { buzz(); void complete_.current(s, s.hold!); }, Math.max(0, hold.start + cur.hold * 1000 - Date.now())); return () => clearTimeout(t); }, [hold, cur]);
  async function undo(s: PSet) { const r = await saveSet(s.id, { reps: s.reps, seconds: s.seconds, weight: s.weight, done: false }); if (r.error) return toast(r.error, true); patch(s.id, { done: false }); setRest(null); setDraft({ reps: s.reps ?? undefined, weight: s.weight ?? undefined }); }
  const act = (f: () => Promise<{ error?: string } | void>) => start(async () => { const r = await f(); if (r?.error) toast(r.error, true); });
  const finish = () => { if (done < all.length && !window.confirm(`Finish now? ${all.length - done} of ${all.length} sets are not completed and will be left out.`)) return; act(() => finishWorkout(id)); };
  const jump = (i: number) => { setAt(i); setDraft({}); setHold(null); };

  return (
    <div className="on-dark min-h-dvh bg-ink text-paper">
      <header className="sticky top-0 z-20 bg-ink/95 px-4 pt-3 pb-3 backdrop-blur sm:px-6"><div className="mx-auto flex max-w-6xl items-center gap-3">
        <Link href="/home" aria-label="Leave workout mode. Your workout stays open" className="grid size-11 shrink-0 place-items-center rounded-control hover:bg-white/10"><X className="size-5" aria-hidden /></Link>
        <div className="min-w-0 flex-1"><h1 className="truncate text-sm text-paper/75">{name}</h1><p className="num text-xl font-bold" aria-label="Elapsed time">{elapsed === null ? "\u00a0" : stopwatch(elapsed)}</p></div>
        <button type="button" disabled={busy} className={btn("onDark")} onClick={() => act(() => pauseWorkout(id, !paused))}>{paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}<span className="max-sm:sr-only">{paused ? "Resume" : "Pause"}</span></button><button type="button" disabled={busy || !done} className={btn(done === all.length ? "primary" : "onDark")} onClick={finish}>{busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}Finish</button></div>
        <Meter dark className="mx-auto mt-2 max-w-6xl text-sm" label="Workout progress" value={done} max={all.length} text={`${done} of ${all.length} sets`} /></header>

      {paused ? <main className="mx-auto grid min-h-[70dvh] max-w-md content-center gap-5 px-6 text-center"><h2 className="display text-5xl">Paused</h2><p className="text-paper/75">Your sets are saved. The clock is stopped until you continue, even if you close the app.</p><button type="button" className={btn("primary", "lg")} disabled={busy} onClick={() => act(() => pauseWorkout(id, false))}>Resume workout</button><button type="button" className="py-2 text-paper/75 underline underline-offset-4 hover:text-paper" onClick={() => { if (window.confirm("Discard this workout? The sets you completed will be deleted.")) act(() => discardWorkout(id)); }}>Discard workout</button></main> : (
        <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-[1.35fr_1fr] lg:gap-10 lg:pt-4">
          <div><ExerciseDemo key={at} demo={ex.demo} name={ex.name} priority className="max-lg:!aspect-[2/1]" />
            <div className="mt-4 flex items-start justify-between gap-3 max-lg:mt-3"><div><h2 className="display text-2xl sm:text-3xl">{ex.name}</h2><p className="mt-1 flex items-center gap-2 text-paper/75"><span className="size-2.5 rounded-full bg-pistachio" aria-hidden />{ex.target}</p></div>
              <div className="flex shrink-0"><button type="button" aria-label="Previous exercise" disabled={at === 0} onClick={() => jump(at - 1)} className="grid size-11 place-items-center rounded-control hover:bg-white/10 disabled:opacity-30"><ChevronLeft aria-hidden /></button><button type="button" aria-label="Next exercise" disabled={at === list.length - 1} onClick={() => jump(at + 1)} className="grid size-11 place-items-center rounded-control hover:bg-white/10 disabled:opacity-30"><ChevronRight aria-hidden /></button></div></div>
            <details className="mt-3 lg:hidden"><summary className="py-2 font-semibold">How to do it</summary><Steps steps={ex.steps} /></details><div className="mt-5 max-lg:hidden"><h3 className="font-semibold">How to do it</h3><Steps steps={ex.steps} /></div></div>

          <div className="flex flex-col gap-5 max-lg:row-start-2">
            <section aria-label="Current set" className={clsx("rounded-stage p-5", rest ? "bg-pistachio text-ink" : "bg-charcoal")}>
              {rest ? <div role="timer" aria-label="Rest timer"><div className="flex items-center gap-2 font-semibold"><Timer className="size-5" aria-hidden />Rest</div><p className="num display my-3 text-center text-8xl">{stopwatch(Math.max(0, restLeft))}</p><div className="h-2 overflow-hidden rounded-full bg-black/15"><div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(0, Math.min(100, (restLeft / rest.total) * 100))}%` }} /></div><div className="mt-5 grid grid-cols-2 gap-3"><button type="button" className={btn("outline", "lg", "!border-ink !bg-transparent")} onClick={() => setRest({ end: rest.end + 15000, total: rest.total + 15 })}>Add 15 s</button><button type="button" className={btn("dark", "lg")} onClick={() => setRest(null)}><SkipForward className="size-5" aria-hidden />Skip rest</button></div><p className="mt-4 text-center">Then: {ex.name}, set {cur?.n ?? ex.sets.length} of {ex.sets.length}</p></div>
                : cur ? <><div className="mb-5 flex items-baseline justify-between gap-3"><h3 className="title text-2xl">Set {cur.n} of {ex.sets.length}</h3><p className="text-paper/75">Target {target({ reps_min: cur.min, reps_max: cur.max, hold_seconds: cur.hold })}</p></div>
                  <div className="grid gap-4">{cur.hold ? <p role="timer" className="num display py-2 text-center text-7xl">{stopwatch(hold ? Math.max(0, cur.hold - held) : cur.hold)}</p> : <Stepper key={`r${cur.id}`} label="Reps completed" value={reps} step={1} max={1000} onChange={(n) => setDraft((d) => ({ ...d, reps: Math.round(n) }))} />}
                    {(ex.loaded || (!cur.hold && weight > 0)) && <Stepper key={`w${cur.id}`} label={ex.loaded ? "Weight lifted" : "Added weight"} suffix={unit} value={weight} step={inc} max={units === "metric" ? 1000 : 2000} onChange={(n) => setDraft((d) => ({ ...d, weight: n }))} />}</div>
                  {ex.last && <p className="num mt-3 text-sm text-paper/70">Last time: {[ex.last.reps ? `${ex.last.reps} reps` : "", ex.last.weight ? `${ex.last.weight} ${unit}` : ""].filter(Boolean).join(" at ") || "completed"}</p>}
                  {cur.hold && !hold ? <div className="mt-5 grid gap-2"><button type="button" className={btn("primary", "lg", "w-full")} onClick={() => setHold({ start: Date.now() })}><Play className="size-5" aria-hidden />Start timer</button><button type="button" disabled={saving} className={btn("onDark", "md", "w-full")} onClick={() => complete(cur)}>I did it without the timer</button></div>
                    : <button type="button" disabled={saving} className={btn("primary", "lg", "mt-5 w-full")} onClick={() => complete(cur, cur.hold ? Math.max(1, held) : undefined)}>{saving ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Check className="size-5" aria-hidden />}{cur.hold ? "Stop and save" : "Complete set"}</button>}</>
                  : <div className="grid gap-4 py-2"><h3 className="title text-2xl">{done === all.length ? "That was the last set" : "Exercise complete"}</h3>{done === all.length ? <button type="button" disabled={busy} className={btn("primary", "lg")} onClick={finish}>Finish workout</button> : next && <button type="button" className={btn("primary", "lg")} onClick={() => jump(list.indexOf(next))}>Go to {next.name}</button>}</div>}
            </section>
            <ol aria-label="Sets of this exercise" className="border-t border-white/12">{ex.sets.map((s) => <li key={s.id} className={clsx("num flex min-h-11 items-center justify-between border-b border-white/12 py-1", !s.done && s !== cur && "text-paper/60")}><span>Set {s.n}</span><span className="flex items-center gap-2 font-semibold">{s.done ? <>{s.seconds ? clock(s.seconds) : `${s.reps} reps`}{s.weight ? ` at ${s.weight} ${unit}` : ""}<Check className="size-5 text-pistachio" aria-label="completed" /><button type="button" className="rounded-md px-2 py-2 text-sm font-normal text-paper/70 underline underline-offset-4 hover:text-paper" aria-label={`Edit set ${s.n}`} onClick={() => undo(s)}>Edit</button></> : s === cur ? "Now" : target({ reps_min: s.min, reps_max: s.max, hold_seconds: s.hold })}</span></li>)}</ol>
            {next && <section aria-label="Next exercise" className="flex items-center gap-4"><div className="w-24 shrink-0"><ExerciseDemoStill demo={next.demo} /></div><div><p className="text-sm text-paper/70">Next exercise</p><p className="font-semibold">{next.name}</p><p className="text-sm text-paper/70">{next.sets.length} × {target({ reps_min: next.sets[0].min, reps_max: next.sets[0].max, hold_seconds: next.sets[0].hold })}</p></div></section>}
          </div>
        </main>
      )}
    </div>
  );
}
const Steps = ({ steps }: { steps: string[] }) => <ol className="mt-2 grid list-decimal gap-2 pl-5 text-paper/80 marker:text-pistachio">{steps.map((s) => <li key={s}>{s}</li>)}</ol>;
/* eslint-disable-next-line @next/next/no-img-element -- tiny static thumbnail */
const ExerciseDemoStill = ({ demo }: { demo: Demo }) => (demo.poster ? <img src={demo.poster} alt="" className="aspect-[4/3] w-full rounded-control object-cover" /> : <div className="aspect-[4/3] rounded-control bg-charcoal" />);
