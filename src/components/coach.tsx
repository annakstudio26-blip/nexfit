"use client";
import clsx from "clsx";
import { ArrowUp, Square } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { clearCoach } from "@/actions/coach";
import { ActionButton } from "./form";
import { btn, textLink } from "./ui";

type Msg = { role: string; content: string };
const inside = (href?: string) => Boolean(href && /^\/workouts\/(exercises|programs)\/[a-z0-9-]+$/.test(href));
function Answer({ children }: { children: string }) {
  return <div className="grid gap-3 [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"><Markdown disallowedElements={["img", "h1", "h2"]} unwrapDisallowed components={{ a: ({ href, children }) => (inside(href) ? <Link href={href!} className={textLink}>{children}</Link> : <>{children}</>) }}>{children}</Markdown></div>;
}
export function CoachChat({ initial, starters, enabled }: { initial: Msg[]; starters: string[]; enabled: boolean }) {
  const [list, setList] = useState(initial), [text, setText] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), end = useRef<HTMLDivElement>(null), abort = useRef<AbortController>(null);
  useEffect(() => { if (list.length) end.current?.scrollIntoView({ block: "end" }); }, [list]);
  useEffect(() => () => abort.current?.abort(), []);
  async function send(raw: string) {
    const message = raw.trim(); if (!message || busy) return;
    setText(""); setError(""); setBusy(true); setList((l) => [...l, { role: "user", content: message }, { role: "assistant", content: "" }]);
    const put = (f: (s: string) => string) => setList((l) => [...l.slice(0, -1), { role: "assistant", content: f(l.at(-1)!.content) }]);
    let bad = "", finished = false; abort.current = new AbortController();
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message }), signal: abort.current.signal });
      if (!res.ok || !res.headers.get("content-type")?.includes("ndjson")) bad = (await res.json().catch(() => null))?.error ?? "Your session has ended. Reload the page and log in again.";
      else {
        const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader(); let buf = "";
        for (;;) {
          const { value, done } = await reader.read(); if (done) break;
          buf += value; const lines = buf.split("\n"); buf = lines.pop()!;
          for (const line of lines) { const m = JSON.parse(line); if (m.t) put((s) => s + m.t); if (m.replace) put(() => m.replace); if (m.error) bad = m.error; if (m.done) finished = true; }
        }
        if (!finished && !bad) bad = "The answer stopped early. Check your connection and ask again.";
      }
    } catch { bad = abort.current.signal.aborted ? "" : "The coach could not be reached. Check your connection."; }
    setList((l) => (l.at(-1)?.role === "assistant" && !l.at(-1)!.content ? l.slice(0, -1) : l)); setError(bad); setBusy(false);
  }
  return (
    <div className="flex flex-1 flex-col">
      {list.length > 0 && !busy && <ActionButton className="-ml-3 self-start" action={clearCoach} variant="quiet" confirm="Delete this whole conversation?" onDone={() => { setList([]); setError(""); }}>Delete conversation</ActionButton>}
      <div className="grid flex-1 content-start gap-5 py-6" aria-live="polite" aria-busy={busy}>
        {!list.length && <div><p className="title text-lg">What do you want to work on?</p><ul className="mt-4 grid gap-2 sm:grid-cols-2">{starters.map((s) => <li key={s}><button type="button" disabled={!enabled} onClick={() => send(s)} className="h-full min-h-14 w-full rounded-control border border-[#b9beb3] bg-white px-4 py-3 text-left font-medium enabled:hover:border-ink disabled:text-muted">{s}</button></li>)}</ul></div>}
        {list.map((m, i) => <div key={i} className={clsx("max-w-[68ch]", m.role === "user" ? "justify-self-end rounded-stage rounded-br-md bg-ink px-4 py-3 break-words whitespace-pre-wrap text-paper" : "w-full")}><span className="sr-only">{m.role === "user" ? "You: " : "Coach: "}</span>{m.role === "user" ? m.content : m.content ? <Answer>{m.content}</Answer> : <span className="text-muted motion-safe:animate-pulse">Looking at your training…</span>}</div>)}
        {error && <p role="alert" className="rounded-control bg-danger-soft px-4 py-3 text-danger">{error}</p>}<div ref={end} className="scroll-mb-40" />
      </div>
      <form className="sticky bottom-20 z-10 bg-paper pt-2 pb-3 lg:bottom-0" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <div className="flex items-end gap-2"><label htmlFor="coach-in" className="sr-only">Message to the coach</label><textarea id="coach-in" rows={1} maxLength={2000} disabled={!enabled} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }} placeholder={enabled ? "Ask about training, technique, recovery or food" : "The coach is switched off"} className="field [field-sizing:content] max-h-40 resize-none" />
          {busy ? <button type="button" aria-label="Stop" className={btn("dark", "md", "!min-h-12 !w-12 !px-0")} onClick={() => abort.current?.abort()}><Square className="size-4 fill-current" aria-hidden /></button> : <button aria-label="Send" disabled={!text.trim() || !enabled} className={btn("primary", "md", "!min-h-12 !w-12 !px-0")}><ArrowUp className="size-5" aria-hidden /></button>}</div>
        <p className="mt-2 text-sm text-muted">AI answers can be wrong. This is general fitness guidance, not medical advice.</p>
      </form>
    </div>
  );
}
