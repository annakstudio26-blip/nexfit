"use client";
import clsx from "clsx";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Demo } from "@/lib/media";

/**
 * Exercise demonstration. Loads only when near the viewport, loops muted, always
 * offers play/pause, stays still for people who prefer reduced motion, and falls
 * back to the still image when the video cannot be played.
 */
export function ExerciseDemo({ demo, name, className, priority }: { demo: Demo; name: string; className?: string; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false), [playing, setPlaying] = useState(false), [failed, setFailed] = useState(false), [gifOn, setGifOn] = useState(false);
  const stopped = useRef(false);
  const hasVideo = demo.videos.length > 0 && !failed, hasGif = !hasVideo && Boolean(demo.gif) && !failed;
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setNear(true);
      const v = video.current;
      if (!v) { if (e.isIntersecting && !calm && !stopped.current) setGifOn(true); return; }
      if (e.isIntersecting && !calm && !stopped.current) v.play().catch(() => {}); else if (!e.isIntersecting) v.pause();
    }, { rootMargin: "120px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, [near, demo]);
  const toggle = useCallback(() => {
    if (hasGif) { setGifOn((v) => { stopped.current = v; return !v; }); return; }
    const v = video.current; if (!v) return;
    if (v.paused) { stopped.current = false; v.play().catch(() => setFailed(true)); } else { stopped.current = true; v.pause(); }
  }, [hasGif]);
  const active = hasGif ? gifOn : playing;
  return (
    <div ref={box} className={clsx("on-dark relative aspect-[4/3] overflow-hidden rounded-stage bg-charcoal", className)}>
      {demo.poster && <Image src={demo.poster} alt={`${name}, working position`} fill sizes="(min-width: 1024px) 720px, 100vw" className="object-contain" priority={priority} unoptimized={demo.poster.startsWith("/")} />}
      {near && hasVideo && (
        <video ref={video} key={demo.videos[0].src} loop muted playsInline preload="metadata" poster={demo.poster ?? undefined} aria-label={`${name}: looping demonstration`} className="absolute inset-0 size-full object-contain" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
          {demo.videos.map((s, i) => <source key={s.src} {...s} onError={i === demo.videos.length - 1 ? () => setFailed(true) : undefined} />)}
        </video>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- animated GIFs must not go through the optimizer */}
      {near && hasGif && gifOn && <img src={demo.gif!} alt={`${name}: looping demonstration`} loading="lazy" className="absolute inset-0 size-full object-contain" onError={() => setFailed(true)} />}
      {(hasVideo || hasGif) && <button type="button" onClick={toggle} aria-label={active ? "Pause demonstration" : "Play demonstration"} className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-ink/80 text-paper hover:bg-ink">{active ? <Pause className="size-5" aria-hidden /> : <Play className="size-5 translate-x-px" aria-hidden />}</button>}
      {!hasVideo && !hasGif && <p className="absolute inset-x-3 bottom-3 rounded-control bg-ink/80 px-3 py-2 text-sm text-paper">{failed ? "The demonstration could not be loaded. Follow the still image and the steps." : demo.poster ? "No animated demonstration yet. Follow the steps." : "No media for this exercise yet."}</p>}
    </div>
  );
}
/** Thumbnail that plays its demonstration while hovered or focused. */
export function Thumb({ demo, name, className, sizes = "(min-width: 1024px) 280px, 50vw" }: { demo: Demo; name: string; className?: string; sizes?: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className={clsx("relative aspect-[4/3] overflow-hidden rounded-[14px] bg-charcoal", className)} onPointerEnter={(e) => { if (e.pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setOn(true); }} onPointerLeave={() => setOn(false)}>
      {demo.poster ? <Image src={demo.poster} alt="" fill sizes={sizes} className="object-cover" unoptimized={demo.poster.startsWith("/")} /> : <span className="grid h-full place-items-center px-2 text-center text-sm text-paper/70">{name}</span>}
      {on && demo.videos.length > 0 && <video autoPlay loop muted playsInline aria-hidden className="absolute inset-0 size-full object-cover">{demo.videos.map((s) => <source key={s.src} {...s} />)}</video>}
    </div>
  );
}
