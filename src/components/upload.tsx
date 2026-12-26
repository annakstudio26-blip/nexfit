"use client";
import clsx from "clsx";
import { LoaderCircle, Upload } from "lucide-react";
import { useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export const IMAGE_TYPES = "image/jpeg,image/png,image/webp";
export const ANY_MEDIA = `${IMAGE_TYPES},image/gif,video/mp4,video/webm`;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm" };

/** Shrinks photos in the browser before upload; this also strips location metadata. */
async function shrink(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/webp", 0.86));
}
/** Uploads straight to Supabase Storage under `folder`; storage policies decide whether it is allowed. */
export function FileUpload({ bucket, folder, accept = IMAGE_TYPES, maxMb, maxPx = 1600, label, onUploaded, name, className, compact }: { bucket: string; folder: string; accept?: string; maxMb: number; maxPx?: number; label: string; onUploaded?: (path: string, type: string) => void | Promise<void>; name?: string; className?: string; compact?: boolean }) {
  const id = useId(), [busy, setBusy] = useState(false), [error, setError] = useState(""), [path, setPath] = useState(""), [type, setType] = useState(""), [preview, setPreview] = useState("");
  async function pick(file?: File) {
    if (!file) return;
    setError("");
    if (!accept.split(",").includes(file.type)) return setError("That file type is not supported.");
    if (file.size > maxMb * 1024 * 1024) return setError(`The file is larger than ${maxMb} MB.`);
    setBusy(true);
    try {
      const photo = IMAGE_TYPES.includes(file.type), body = photo ? await shrink(file, maxPx) : file, mime = body.type || file.type;
      const to = `${folder}/${crypto.randomUUID()}.${EXT[mime] ?? "bin"}`;
      const { error } = await createClient().storage.from(bucket).upload(to, body, { contentType: mime, cacheControl: "31536000" });
      if (error) throw error;
      setPath(to); setType(mime); setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(body); });
      await onUploaded?.(to, mime);
    } catch (e) { console.error(e); setError("The upload did not finish. Check your connection and try again."); }
    setBusy(false);
  }
  return (
    <div className={className}>
      {name && <><input type="hidden" name={name} value={path} /><input type="hidden" name={`${name}_type`} value={type} /></>}
      <label htmlFor={id} className={clsx("flex cursor-pointer items-center gap-3 rounded-control border border-dashed border-stone bg-white font-medium hover:border-ink has-focus-visible:outline-3 has-focus-visible:outline-moss", compact ? "min-h-11 px-4" : "min-h-20 px-5 py-4")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a blob URL */}
        {preview && type.startsWith("image") && !busy ? <img src={preview} alt="" className="size-12 rounded-lg object-cover" /> : busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Upload className="size-5 text-moss" aria-hidden />}
        <span>{busy ? "Uploading…" : path ? "Uploaded. Choose another to replace it" : label}</span>
        <input id={id} type="file" accept={accept} className="sr-only" disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {error && <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}
