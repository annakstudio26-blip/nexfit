"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFail, done, fail, parse, type ActionState } from "@/lib/action";
import { requireViewer } from "@/lib/session";

const uuid = z.uuid(), refresh = () => revalidatePath("/community", "layout");
export async function createPost(_: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer();
  const { data, error } = parse(z.object({ body: z.string().trim().max(2000, "Keep it under 2,000 characters.").default(""), visibility: z.enum(["public", "followers", "private"]), kind: z.enum(["update", "milestone"]).default("update"), media: z.string().optional(), media_type: z.string().optional(), session_id: uuid.optional() }), form);
  if (error) return error;
  if (data.media && !data.media.startsWith(`${v.id}/`)) return fail("That file cannot be used.");
  let workout_summary = null;
  if (data.session_id) {
    const s = await v.supabase.from("workout_sessions").select("name, duration_seconds, volume_kg, workout_sets(id)").eq("id", data.session_id).eq("status", "completed").single();
    if (s.error) return dbFail(s.error, "That workout could not be shared.");
    workout_summary = { name: s.data.name, minutes: Math.max(1, Math.round((s.data.duration_seconds ?? 0) / 60)), sets: s.data.workout_sets.length, volume_kg: s.data.volume_kg };
  }
  if (!data.body && !data.media && !workout_summary) return fail("Write something or add a photo or video.", { body: "Write something or add a photo or video." });
  const r = await v.supabase.from("community_posts").insert({ author_id: v.id, body: data.body, visibility: data.visibility, kind: workout_summary ? "workout" : data.kind, media_path: data.media ?? null, media_type: data.media ? (data.media_type?.startsWith("video") ? "video" : "image") : null, workout_summary });
  if (r.error) return dbFail(r.error, "Your post could not be published. Try again in a moment.");
  refresh(); return done("Posted");
}
export async function deletePost(id: string): Promise<ActionState> {
  const v = await requireViewer(), r = await v.supabase.from("community_posts").delete().eq("id", uuid.parse(id)).eq("author_id", v.id).select("media_path").maybeSingle();
  if (r.error) return dbFail(r.error);
  if (r.data?.media_path) await v.supabase.storage.from("post-media").remove([r.data.media_path]);
  refresh(); return done("Post deleted");
}
export async function toggleLike(id: string, on: boolean): Promise<ActionState> {
  const v = await requireViewer(), t = v.supabase.from("likes"), post_id = uuid.parse(id);
  const { error } = on ? await t.insert({ post_id, user_id: v.id }) : await t.delete().eq("post_id", post_id).eq("user_id", v.id);
  if (error && error.code !== "23505") return dbFail(error, "This post is no longer available.");
  refresh(); return { ok: true };
}
export async function addComment(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer(), { data, error } = parse(z.object({ body: z.string("Write a comment.").trim().min(1, "Write a comment.").max(600, "Keep it under 600 characters.") }), form);
  if (error) return error;
  const r = await v.supabase.from("comments").insert({ post_id: uuid.parse(id), author_id: v.id, body: data.body });
  if (r.error) return dbFail(r.error, "Your comment could not be posted.");
  refresh(); return { ok: true };
}
export async function deleteComment(id: string): Promise<ActionState> {
  const v = await requireViewer(), r = await v.supabase.from("comments").delete().eq("id", uuid.parse(id));
  if (r.error) return dbFail(r.error);
  refresh(); return done("Comment deleted");
}
export async function reportPost(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireViewer(), { data, error } = parse(z.object({ reason: z.string("Tell us what is wrong.").trim().min(3, "Tell us what is wrong.").max(300) }), form);
  if (error) return error;
  const r = await v.supabase.from("post_reports").insert({ post_id: uuid.parse(id), reporter_id: v.id, reason: data.reason });
  if (r.error && r.error.code !== "23505") return dbFail(r.error);
  return done("Reported. A moderator will review it");
}
export async function follow(memberId: string, on: boolean): Promise<ActionState> {
  const v = await requireViewer(), t = v.supabase.from("followers"), following_id = uuid.parse(memberId);
  const { error } = on ? await t.insert({ follower_id: v.id, following_id }) : await t.delete().eq("follower_id", v.id).eq("following_id", following_id);
  if (error && error.code !== "23505") return dbFail(error);
  refresh(); return { ok: true };
}
export async function answerFollower(memberId: string, accept: boolean): Promise<ActionState> {
  const v = await requireViewer(), t = v.supabase.from("followers"), id = uuid.parse(memberId);
  const { error } = accept ? await t.update({ status: "accepted" }).eq("follower_id", id).eq("following_id", v.id) : await t.delete().eq("follower_id", id).eq("following_id", v.id);
  if (error) return dbFail(error);
  refresh(); revalidatePath("/profile"); return done(accept ? "Request accepted" : "Removed");
}
export async function joinChallenge(id: string, on: boolean): Promise<ActionState> {
  const v = await requireViewer(), t = v.supabase.from("challenge_participants"), challenge_id = uuid.parse(id);
  const { error } = on ? await t.insert({ challenge_id, user_id: v.id }) : await t.delete().eq("challenge_id", challenge_id).eq("user_id", v.id);
  if (error && error.code !== "23505") return dbFail(error, "This challenge has ended.");
  refresh(); return done(on ? "You are in" : "You left the challenge");
}
