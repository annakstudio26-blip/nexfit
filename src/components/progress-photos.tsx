"use client";
import { Camera, Trash2 } from "lucide-react";
import { useState } from "react";
import { addPhoto, deletePhoto } from "@/actions/tracking";
import { shortDate } from "@/lib/labels";
import { ActionButton, Modal, toast } from "./form";
import { Empty } from "./ui";
import { FileUpload } from "./upload";
export type Photo = { id: string; url: string; pose: string; date: string };
const POSES = { front: "Front", side: "Side", back: "Back" } as Record<string, string>;

export function AddPhoto({ userId, today }: { userId: string; today: string }) {
  const [pose, setPose] = useState("front"), [date, setDate] = useState(today);
  return <Modal trigger={<><Camera className="size-4" aria-hidden />Add photo</>} size="sm" variant="dark" title="Add a progress photo">{(close) => <div className="grid gap-4"><p className="text-muted">Stored privately. Only you can open it; location data is removed before upload.</p>
    <div className="grid grid-cols-2 gap-3"><label className="font-medium">Pose<select className="field mt-1.5" value={pose} onChange={(e) => setPose(e.target.value)}>{Object.entries(POSES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label><label className="font-medium">Date<input type="date" className="field mt-1.5" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></label></div>
    <FileUpload bucket="progress-photos" folder={userId} maxMb={20} label="Choose a photo to upload" onUploaded={async (path) => { const r = await addPhoto(path, pose, date); if (r.error) toast(r.error, true); else { toast(r.message!); close(); } }} /></div>}</Modal>;
}
/* eslint-disable @next/next/no-img-element -- private, short-lived signed URLs must not enter the image optimizer cache */
export function Photos({ photos }: { photos: Photo[] }) {
  const [pose, setPose] = useState(photos.at(-1)?.pose ?? "front"), same = photos.filter((p) => p.pose === pose), [a, setA] = useState(""), [b, setB] = useState(""), [cut, setCut] = useState(50);
  if (!photos.length) return <Empty icon={Camera} title="Your first photo is the “before”">Use the same light, distance and pose each time. Monthly photos show change that the scale misses.</Empty>;
  const before = same.find((p) => p.id === a) ?? same[0], after = same.find((p) => p.id === b) ?? same.at(-1)!, opts = same.map((p) => <option key={p.id} value={p.id}>{shortDate(p.date)}</option>);
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div><div className="mb-3 flex flex-wrap gap-3"><label className="text-sm">Pose<select className="field" value={pose} onChange={(e) => { setPose(e.target.value); setA(""); setB(""); }}>{[...new Set(photos.map((p) => p.pose))].map((k) => <option key={k} value={k}>{POSES[k]}</option>)}</select></label>{same.length > 1 && <><label className="text-sm">Before<select className="field" value={before.id} onChange={(e) => setA(e.target.value)}>{opts}</select></label><label className="text-sm">After<select className="field" value={after.id} onChange={(e) => setB(e.target.value)}>{opts}</select></label></>}</div>
        {same.length > 1 ? <div className="on-dark relative aspect-[3/4] overflow-hidden rounded-stage bg-charcoal"><img src={after.url} alt={`After, ${shortDate(after.date)}`} className="absolute inset-0 size-full object-cover" /><img src={before.url} alt={`Before, ${shortDate(before.date)}`} className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - cut}% 0 0)` }} /><div className="pointer-events-none absolute inset-y-0 w-0.5 bg-pistachio" style={{ left: `${cut}%` }} /><span className="absolute top-3 left-3 rounded-md bg-ink/80 px-2 py-1 text-sm text-paper">Before</span><span className="absolute top-3 right-3 rounded-md bg-ink/80 px-2 py-1 text-sm text-paper">After</span><input type="range" min={0} max={100} value={cut} onChange={(e) => setCut(+e.target.value)} aria-label="Move the divider between before and after" className="absolute inset-x-4 bottom-4 accent-pistachio" /></div> : <p className="rounded-stage bg-black/5 p-6 text-muted">Add a second {POSES[pose].toLowerCase()} photo to compare before and after.</p>}</div>
      <ul className="grid grid-cols-3 content-start gap-3">{[...photos].reverse().map((p) => <li key={p.id} className="relative"><img src={p.url} alt={`${POSES[p.pose]}, ${shortDate(p.date)}`} loading="lazy" className="aspect-[3/4] w-full rounded-[14px] bg-line object-cover" /><p className="mt-1 text-sm text-muted">{POSES[p.pose]}, {shortDate(p.date)}</p><ActionButton variant="none" className="absolute top-1.5 right-1.5 grid size-10 place-items-center rounded-full bg-ink/75 text-paper hover:bg-ink" action={deletePhoto.bind(null, p.id)} confirm="Delete this photo permanently?" aria-label={`Delete photo from ${shortDate(p.date)}`}><Trash2 className="size-4" aria-hidden /></ActionButton></li>)}</ul>
    </div>
  );
}
