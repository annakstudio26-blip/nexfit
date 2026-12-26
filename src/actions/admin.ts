"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbFail, done, fail, parse, type ActionState } from "@/lib/action";
import { EQUIPMENT, GOALS, METRICS } from "@/lib/labels";
import { requireAdmin } from "@/lib/session";

/* Every action checks the role here, and Row Level Security checks it again in the database. */
const uuid = z.uuid(), refresh = () => revalidatePath("/", "layout");
const keys = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const lines = z.string().default("").transform((s) => s.split("\n").map((x) => x.trim()).filter(Boolean));
const int = (lo: number, hi: number, m: string) => z.coerce.number({ error: m }).int(m).min(lo, m).max(hi, m);
const slugify = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item";
const level = z.enum(["beginner", "intermediate", "advanced"]);
const duplicate = (e: { code?: string }) => e.code === "23505";
async function removeFile(v: Awaited<ReturnType<typeof requireAdmin>>, path: string | null | undefined) { if (path && !path.startsWith("/")) await v.supabase.storage.from("media").remove([path]); }

export async function setMember(id: string, role: "member" | "admin", status: "active" | "suspended"): Promise<ActionState> {
  const v = await requireAdmin(), { error } = await v.supabase.rpc("admin_set_member", { p_member: uuid.parse(id), p_role: z.enum(["member", "admin"]).parse(role), p_status: z.enum(["active", "suspended"]).parse(status) });
  if (error) return dbFail(error);
  refresh(); return done("Member updated");
}
export async function saveExercise(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAdmin();
  const { data, error } = parse(z.object({
    name: z.string("Enter a name.").trim().min(2, "Enter a name.").max(80), category_slug: z.string("Choose a category."), target_muscle: z.string("Enter the main muscle.").trim().min(2).max(60), secondary_muscles: lines, equipment: z.array(z.enum(EQUIPMENT)).default([]), difficulty: level,
    instructions: lines.refine((a) => a.length > 0, "Write at least one step."), common_mistakes: lines, safety_tips: lines, default_sets: int(1, 12, "Use 1 to 12 sets."), measure: z.enum(["reps", "time"]),
    reps_min: int(1, 200, "Use 1 to 200 reps.").optional(), reps_max: int(1, 200, "Use 1 to 200 reps.").optional(), hold_seconds: int(5, 7200, "Use 5 to 7,200 seconds.").optional(), rest_seconds: int(0, 600, "Use 0 to 600 seconds."), met: z.coerce.number({ error: "Use a value from 1 to 20." }).min(1, "Use a value from 1 to 20.").max(20, "Use a value from 1 to 20."), is_published: z.literal("on").optional(),
  }).superRefine((x, c) => {
    if (x.measure === "time" && !x.hold_seconds) c.addIssue({ code: "custom", path: ["hold_seconds"], message: "Enter the seconds." });
    if (x.measure === "reps" && (!x.reps_min || !x.reps_max || x.reps_max < x.reps_min)) c.addIssue({ code: "custom", path: ["reps_max"], message: "Enter a range from low to high." });
  }), form, ["equipment"]);
  if (error) return error;
  const { measure, is_published, ...rest } = data, time = measure === "time";
  const row = { ...rest, is_published: Boolean(is_published), reps_min: time ? null : rest.reps_min!, reps_max: time ? null : rest.reps_max!, hold_seconds: time ? rest.hold_seconds! : null };
  if (id) {
    const r = await v.supabase.from("exercises").update(row).eq("id", uuid.parse(id));
    if (r.error) return dbFail(r.error);
    refresh(); return done("Exercise saved");
  }
  const r = await v.supabase.from("exercises").insert({ ...row, slug: slugify(data.name) }).select("id").single();
  if (r.error) return duplicate(r.error) ? fail("There is already an exercise with this name.", { name: "This name is taken." }) : dbFail(r.error);
  refresh(); redirect(`/admin/exercises/${r.data.id}#media`);
}
export async function deleteExercise(id: string): Promise<ActionState> {
  const v = await requireAdmin(), e = uuid.parse(id), [media, used, logged] = await Promise.all([v.supabase.from("exercise_media").select("path").eq("exercise_id", e), v.supabase.from("program_exercises").select("id", { count: "exact", head: true }).eq("exercise_id", e), v.supabase.from("workout_sets").select("id", { count: "exact", head: true }).eq("exercise_id", e)]);
  if (used.count || logged.count) return fail("This exercise is part of programs or workout history. Unpublish it instead.");
  const { error } = await v.supabase.from("exercises").delete().eq("id", e);
  if (error) return dbFail(error);
  await Promise.all((media.data ?? []).map((m) => removeFile(v, m.path)));
  refresh(); redirect("/admin/exercises");
}
/** Adds a file, or replaces the one already holding the same place (kind + format + label). */
export async function setExerciseMedia(exerciseId: string, slot: "thumbnail" | "demo" | "start" | "end", path: string, mime: string): Promise<ActionState> {
  const v = await requireAdmin(), id = uuid.parse(exerciseId);
  if (!path.startsWith(`exercises/${id}/`)) return fail("That file cannot be used.");
  const kind = slot === "demo" ? (mime === "image/gif" ? "gif" : "video") : slot === "thumbnail" ? "thumbnail" : "image", label = slot === "start" ? "Start position" : slot === "end" ? "Working position" : "";
  if (kind === "video" ? !["video/mp4", "video/webm"].includes(mime) : !mime.startsWith("image/")) return fail("That file type does not fit here.");
  const all = await v.supabase.from("exercise_media").select("*").eq("exercise_id", id);
  if (all.error) return dbFail(all.error);
  // a new demo replaces every older demo, so an outdated WebM or GIF is never shown in its place; the second video format is added next to it
  const custom = (p: string) => !p.startsWith("/");
  const old = all.data.filter((m) => (slot === "demo" ? (m.kind === "video" || m.kind === "gif") && !(custom(m.path) && kind === "video" && m.kind === "video" && m.mime_type !== mime) : m.kind === kind && m.label === label));
  const { error } = await v.supabase.from("exercise_media").insert({ exercise_id: id, kind, path, mime_type: mime, label, sort: slot === "end" ? 4 : slot === "start" ? 3 : 0 });
  if (error) return dbFail(error);
  if (old.length) { const r = await v.supabase.from("exercise_media").delete().in("id", old.map((m) => m.id)); if (r.error) return dbFail(r.error); await Promise.all(old.map((m) => removeFile(v, m.path))); }
  refresh(); return done("Media updated");
}
export async function deleteMedia(id: string): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = await v.supabase.from("exercise_media").delete().eq("id", uuid.parse(id)).select("path").maybeSingle();
  if (error) return dbFail(error);
  await removeFile(v, data?.path); refresh(); return done("File removed");
}
export async function saveCategory(slug: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = parse(z.object({ name: z.string("Enter a name.").trim().min(2, "Enter a name.").max(40), sort: int(0, 999, "Use 0 to 999.").default(99) }), form);
  if (error) return error;
  const r = slug ? await v.supabase.from("exercise_categories").update(data).eq("slug", slug) : await v.supabase.from("exercise_categories").insert({ ...data, slug: slugify(data.name) });
  if (r.error) return duplicate(r.error) ? fail("That category already exists.", { name: "This name is taken." }) : dbFail(r.error);
  refresh(); return done("Category saved");
}
export async function deleteCategory(slug: string): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = await v.supabase.from("exercise_categories").delete().eq("slug", slug).select("image_path").maybeSingle();
  if (error) return error.code === "23503" ? fail("Move its exercises to another category first.") : dbFail(error);
  await removeFile(v, data?.image_path); refresh(); return done("Category deleted");
}
export async function saveProgram(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = parse(z.object({ name: z.string("Enter a name.").trim().min(2, "Enter a name.").max(80), objective: z.string("Enter the objective.").trim().min(3, "Enter the objective.").max(160), description: z.string().trim().max(1500).default(""), goals: z.array(z.enum(keys(GOALS))).min(1, "Choose at least one goal."), difficulty: level, location: z.enum(["gym", "home", "outdoor"]), equipment: z.array(z.enum(EQUIPMENT)).default([]), duration_weeks: int(1, 52, "Use 1 to 52 weeks."), days_per_week: int(1, 7, "Use 1 to 7 days."), is_published: z.literal("on").optional() }), form, ["goals", "equipment"]);
  if (error) return error;
  const row = { ...data, is_published: Boolean(data.is_published) };
  if (id) { const r = await v.supabase.from("workout_programs").update(row).eq("id", uuid.parse(id)).is("owner_id", null); if (r.error) return dbFail(r.error); refresh(); return done("Program saved"); }
  const r = await v.supabase.from("workout_programs").insert({ ...row, slug: slugify(data.name) }).select("id").single();
  if (r.error) return duplicate(r.error) ? fail("There is already a program with this name.", { name: "This name is taken." }) : dbFail(r.error);
  refresh(); redirect(`/admin/programs/${r.data.id}`);
}
export async function deleteProgram(id: string): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = await v.supabase.from("workout_programs").delete().eq("id", uuid.parse(id)).is("owner_id", null).select("image_path").maybeSingle();
  if (error) return dbFail(error);
  await removeFile(v, data?.image_path); refresh(); redirect("/admin/programs");
}
export async function addDay(programId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = parse(z.object({ name: z.string("Name the day.").trim().min(2, "Name the day.").max(60) }), form);
  if (error) return error;
  const days = await v.supabase.from("program_days").select("day_index").eq("program_id", uuid.parse(programId)); if (days.error) return dbFail(days.error);
  const free = [0, 1, 2, 3, 4, 5, 6].find((i) => i > Math.max(-1, ...days.data.map((d) => d.day_index))) ?? [0, 1, 2, 3, 4, 5, 6].find((i) => !days.data.some((d) => d.day_index === i));
  if (free === undefined) return fail("A program can have at most 7 different days.");
  const r = await v.supabase.from("program_days").insert({ program_id: programId, name: data.name, day_index: free });
  if (r.error) return dbFail(r.error);
  refresh(); return done("Day added");
}
export async function deleteDay(id: string): Promise<ActionState> {
  const v = await requireAdmin(), { error } = await v.supabase.from("program_days").delete().eq("id", uuid.parse(id));
  if (error) return dbFail(error);
  refresh(); return done("Day deleted");
}
export async function moderatePost(id: string, hidden: boolean): Promise<ActionState> {
  const v = await requireAdmin(), post = uuid.parse(id), { error } = await v.supabase.rpc("admin_moderate_post", { p_post: post, p_hidden: hidden });
  if (error) return dbFail(error);
  if (hidden) await v.supabase.from("post_reports").delete().eq("post_id", post);
  refresh(); return done(hidden ? "Post hidden" : "Post restored");
}
export async function dismissReports(postId: string): Promise<ActionState> {
  const v = await requireAdmin(), { error } = await v.supabase.from("post_reports").delete().eq("post_id", uuid.parse(postId));
  if (error) return dbFail(error);
  refresh(); return done("Reports dismissed");
}
export async function saveChallenge(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = parse(z.object({ title: z.string("Enter a title.").trim().min(3, "Enter a title.").max(80), description: z.string().trim().max(500).default(""), metric: z.enum(keys(METRICS)), target: int(1, 10_000_000, "Enter a goal above zero."), starts_on: z.iso.date("Choose a start date."), ends_on: z.iso.date("Choose an end date.") }).refine((x) => x.ends_on >= x.starts_on, { path: ["ends_on"], message: "The end must be after the start." }), form);
  if (error) return error;
  const r = id ? await v.supabase.from("challenges").update(data).eq("id", uuid.parse(id)) : await v.supabase.from("challenges").insert(data);
  if (r.error) return dbFail(r.error);
  refresh(); return done("Challenge saved");
}
export async function deleteChallenge(id: string): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = await v.supabase.from("challenges").delete().eq("id", uuid.parse(id)).select("image_path").maybeSingle();
  if (error) return dbFail(error);
  await removeFile(v, data?.image_path); refresh(); return done("Challenge deleted");
}
/** One picture slot on a site area, program, category or challenge. */
export async function setImage(where: "site" | "program" | "category" | "challenge", id: string, path: string | null): Promise<ActionState> {
  const v = await requireAdmin(), s = v.supabase;
  if (path && !path.startsWith("images/")) return fail("That file cannot be used.");
  const [old, run] = where === "site" ? [s.from("site_images").select("p:path").eq("key", id), () => s.from("site_images").update({ path }).eq("key", id)] as const
    : where === "category" ? [s.from("exercise_categories").select("p:image_path").eq("slug", id), () => s.from("exercise_categories").update({ image_path: path }).eq("slug", id)] as const
    : where === "program" ? [s.from("workout_programs").select("p:image_path").eq("id", uuid.parse(id)), () => s.from("workout_programs").update({ image_path: path }).eq("id", id)] as const
    : [s.from("challenges").select("p:image_path").eq("id", uuid.parse(id)), () => s.from("challenges").update({ image_path: path }).eq("id", id)] as const;
  const before = (await old.maybeSingle()).data as { p: string | null } | null, { error } = await run();
  if (error) return dbFail(error);
  await removeFile(v, before?.p); refresh(); return done(path ? "Image updated" : "Image removed");
}
export async function setImageAlt(key: string, _: ActionState, form: FormData): Promise<ActionState> {
  const v = await requireAdmin(), { data, error } = parse(z.object({ alt: z.string().trim().max(200).default("") }), form);
  if (error) return error;
  const r = await v.supabase.from("site_images").update({ alt: data.alt }).eq("key", key);
  if (r.error) return dbFail(r.error);
  refresh(); return done("Description saved");
}
