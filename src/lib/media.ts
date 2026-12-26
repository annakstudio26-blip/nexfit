import type { Tables } from "@/lib/database.types";
import { SUPABASE_URL } from "@/lib/env";

/** Paths starting with "/" ship with the app; everything else lives in a public storage bucket. */
export const mediaUrl = (path: string, bucket = "media") => (path.startsWith("/") ? path : `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`);
export const avatarUrl = (path: string | null) => (path ? mediaUrl(path, "avatars") : null);

type Media = Pick<Tables<"exercise_media">, "kind" | "path" | "mime_type" | "label" | "sort">;
export type Demo = { poster: string | null; videos: { src: string; type: string }[]; gif: string | null; stills: { src: string; label: string }[] };
export function toDemo(media: Media[]): Demo {
  const by = (k: Media["kind"]) => media.filter((m) => m.kind === k).sort((a, b) => a.sort - b.sort);
  return {
    poster: by("thumbnail").map((m) => mediaUrl(m.path))[0] ?? null,
    // WebM first: smaller, and browsers that cannot play it fall through to MP4
    videos: by("video").sort((a, b) => b.mime_type.localeCompare(a.mime_type)).map((m) => ({ src: mediaUrl(m.path), type: m.mime_type })),
    gif: by("gif").map((m) => mediaUrl(m.path))[0] ?? null,
    stills: by("image").map((m) => ({ src: mediaUrl(m.path), label: m.label })),
  };
}
