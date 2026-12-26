import "server-only";
import type { Viewer } from "@/lib/session";

const SELECT = "id, author_id, kind, body, media_path, media_type, workout_summary, visibility, is_hidden, created_at, profiles!community_posts_author_id_fkey!inner(id, username, full_name, avatar_path), likes(user_id), comments(id, body, created_at, author_id, profiles!comments_author_id_fkey(username, full_name, avatar_path))";
type Workout = { name: string; minutes: number; sets: number; volume_kg: number };
/** Row Level Security already limits this to posts the member may see. */
export async function getFeed(v: Viewer, o: { authors?: string[]; before?: string; limit?: number }) {
  const limit = o.limit ?? 15;
  let q = v.supabase.from("community_posts").select(SELECT).order("created_at", { ascending: false }).order("created_at", { referencedTable: "comments" }).limit(limit + 1);
  if (o.authors) q = q.in("author_id", o.authors);
  if (o.before) q = q.lt("created_at", o.before);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const rows = data.slice(0, limit), paths = rows.flatMap((r) => (r.media_path ? [r.media_path] : []));
  const signed = paths.length ? await v.supabase.storage.from("post-media").createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed.data ?? []).map((s) => [s.path, s.signedUrl]));
  return {
    posts: rows.map((r) => ({
      id: r.id, kind: r.kind, body: r.body, visibility: r.visibility, hidden: r.is_hidden, created_at: r.created_at, author: r.profiles, workout: r.workout_summary as Workout | null,
      media: r.media_path && urls.get(r.media_path) ? { url: urls.get(r.media_path)!, type: r.media_type! } : null,
      likes: r.likes.length, liked: r.likes.some((l) => l.user_id === v.id), comments: r.comments.map((c) => ({ id: c.id, body: c.body, created_at: c.created_at, author_id: c.author_id, author: c.profiles })),
    })),
    older: data.length > limit ? rows.at(-1)!.created_at : null,
  };
}
export type FeedPost = Awaited<ReturnType<typeof getFeed>>["posts"][number];
