"use client";
import clsx from "clsx";
import { Dumbbell, Flag, Heart, MessageCircle, Trash2, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { addComment, createPost, deleteComment, deletePost, follow, reportPost, toggleLike } from "@/actions/community";
import type { FeedPost } from "@/lib/feed";
import { ago, VISIBILITY } from "@/lib/labels";
import { ActionButton, ActionForm, Choices, Input, Modal, Select, Submit, Textarea, toast } from "./form";
import { Avatar, btn } from "./ui";
import { ANY_MEDIA, FileUpload } from "./upload";

export function PostForm({ userId, sessionId }: { userId: string; sessionId?: string }) {
  const [n, setN] = useState(0), router = useRouter();
  return (
    <ActionForm key={n} action={createPost} noValidate className="grid gap-4" onDone={() => { setN(n + 1); if (sessionId) router.push("/community"); }}>
      {sessionId && <><input type="hidden" name="session_id" value={sessionId} /><p className="text-muted">Your post shows the workout name, time, number of sets and total weight lifted.</p></>}
      <Textarea label={sessionId ? "Say something about it (optional)" : "What happened in your training?"} name="body" maxLength={2000} />
      {!sessionId && <Choices label="Type" name="kind" options={{ update: "Progress update", milestone: "Milestone" }} defaultValue="update" />}
      <FileUpload bucket="post-media" folder={userId} accept={ANY_MEDIA} maxMb={50} name="media" label="Add a photo or video" compact />
      <div className="flex flex-wrap items-end justify-between gap-3"><Select label="Who can see this" name="visibility" options={VISIBILITY} defaultValue="followers" className="min-w-48" /><Submit>Post</Submit></div>
    </ActionForm>
  );
}
export function FollowButton({ id, state, name }: { id: string; state: "none" | "pending" | "accepted"; name: string }) {
  return <ActionButton action={follow.bind(null, id, state === "none")} variant={state === "none" ? "dark" : "outline"} aria-label={`${state === "none" ? "Follow" : state === "pending" ? "Cancel request to" : "Unfollow"} ${name}`}>{state === "none" ? "Follow" : state === "pending" ? "Requested" : "Following"}</ActionButton>;
}
function Like({ p }: { p: FeedPost }) {
  const [s, set] = useOptimistic({ on: p.liked, n: p.likes }), [, start] = useTransition();
  return <button type="button" aria-pressed={s.on} aria-label={`Like, ${s.n}`} className="num flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold hover:bg-black/5" onClick={() => start(async () => { set({ on: !s.on, n: s.n + (s.on ? -1 : 1) }); const r = await toggleLike(p.id, !s.on); if (r.error) toast(r.error, true); })}><Heart key={String(s.on)} className={clsx("size-5", s.on && "pop fill-moss text-moss")} aria-hidden />{s.n}</button>;
}
export function Post({ p, me, units }: { p: FeedPost; me: string; units: "metric" | "imperial" }) {
  const [open, setOpen] = useState(false), w = p.workout, vol = w ? Math.round(units === "imperial" ? w.volume_kg / 0.45359237 : w.volume_kg) : 0;
  return (
    <article className="border-b border-line py-6 first:pt-0">
      <header className="flex items-center gap-3"><Link href={`/community/members/${p.author.username}`} aria-hidden tabIndex={-1}><Avatar path={p.author.avatar_path} name={p.author.full_name} size={44} /></Link><div className="min-w-0 flex-1"><Link href={`/community/members/${p.author.username}`} className="font-semibold hover:underline">{p.author.full_name}</Link><p className="text-sm text-muted">{ago(p.created_at)}{p.visibility !== "public" && `, ${VISIBILITY[p.visibility].toLowerCase()}`}</p></div>
        {p.author.id === me ? <ActionButton variant="none" className="grid size-11 place-items-center rounded-control text-muted hover:bg-black/5 hover:text-danger" action={deletePost.bind(null, p.id)} confirm="Delete this post? Likes and comments go with it." aria-label="Delete post"><Trash2 className="size-5" aria-hidden /></ActionButton>
          : <Modal trigger={<Flag className="size-5" aria-hidden />} label="Report post" triggerClass="grid size-11 place-items-center rounded-control text-muted hover:bg-black/5 hover:text-ink" title="Report this post">{(close) => <ActionForm action={reportPost.bind(null, p.id)} noValidate className="grid gap-4" onDone={close}><Textarea label="What is wrong with it?" name="reason" maxLength={300} /><Submit>Send report</Submit></ActionForm>}</Modal>}</header>
      {p.hidden && <p className="mt-3 rounded-control bg-danger-soft px-3 py-2 text-danger">A moderator has hidden this post. Only you can see it.</p>}
      {p.kind === "milestone" && <p className="mt-4 inline-flex items-center gap-2 rounded-md bg-pistachio px-2.5 py-1 font-semibold"><Trophy className="size-4" aria-hidden />Milestone</p>}
      {p.body && <p className="mt-3 max-w-[70ch] text-[1.0625rem] break-words whitespace-pre-wrap">{p.body}</p>}
      {w && <div className="stage mt-4 p-5"><p className="flex items-center gap-2 font-semibold"><Dumbbell className="size-5 text-pistachio" aria-hidden />{w.name}</p><dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">{[["Time", `${w.minutes} min`], ["Sets", w.sets], ...(vol ? [["Lifted", `${vol.toLocaleString("en")} ${units === "imperial" ? "lb" : "kg"}`]] : [])].map(([a, b]) => <div key={a}><dt className="text-sm text-paper/70">{a}</dt><dd className="num text-xl font-bold">{b}</dd></div>)}</dl></div>}
      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not cacheable by the optimizer */}
      {p.media && (p.media.type === "video" ? <video src={p.media.url} controls playsInline preload="metadata" className="mt-4 max-h-[34rem] w-full rounded-stage bg-ink" /> : <img src={p.media.url} alt={`Photo shared by ${p.author.full_name}`} loading="lazy" className="mt-4 max-h-[34rem] w-full rounded-stage bg-line object-cover" />)}
      <div className="-ml-3 mt-2 flex"><Like p={p} /><button type="button" aria-expanded={open} aria-label={`Comments, ${p.comments.length}`} className="num flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold hover:bg-black/5" onClick={() => setOpen(!open)}><MessageCircle className="size-5" aria-hidden />{p.comments.length}</button></div>
      {open && <div className="mt-2 grid gap-4 border-l-2 border-line pl-4">{p.comments.map((c) => <div key={c.id} className="flex gap-3"><Avatar path={c.author?.avatar_path ?? null} name={c.author?.full_name ?? "Member"} size={32} /><div className="min-w-0 flex-1"><p className="text-sm">{c.author ? <Link href={`/community/members/${c.author.username}`} className="font-semibold hover:underline">{c.author.full_name}</Link> : <span className="font-semibold">Member</span>} <span className="text-muted">{ago(c.created_at)}</span></p><p className="break-words">{c.body}</p></div>{(c.author_id === me || p.author.id === me) && <ActionButton variant="none" className="grid size-9 place-items-center text-muted hover:text-danger" action={deleteComment.bind(null, c.id)} aria-label="Delete comment"><Trash2 className="size-4" aria-hidden /></ActionButton>}</div>)}
        <ActionForm action={addComment.bind(null, p.id)} noValidate resetOnDone className="flex items-end gap-2"><Input label="Add a comment" hideLabel placeholder="Add a comment" name="body" maxLength={600} className="flex-1" autoComplete="off" /><Submit variant="dark">Send</Submit></ActionForm></div>}
    </article>
  );
}
export const olderLink = btn("outline");
