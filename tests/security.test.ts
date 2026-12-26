/** Runs against a local Supabase (npm run db:start). Verifies that the database itself enforces privacy. */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "../src/lib/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, secret = process.env.SUPABASE_SECRET_KEY!;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("security tests create and delete users; run them against a local Supabase only");
type DB = SupabaseClient<Database>;
const opts = { auth: { persistSession: false } };
const root: DB = createClient(url, secret, opts);
const stamp = Date.now();
const made: string[] = [];
async function member(name: string) {
  const email = `${name}-${stamp}@example.com`, password = "correct-horse-1";
  const db: DB = createClient(url, pub, opts);
  const { data, error } = await db.auth.signUp({ email, password });
  if (error) throw error;
  made.push(data.user!.id);
  return { db, id: data.user!.id };
}
let a: Awaited<ReturnType<typeof member>>, b: typeof a, admin: typeof a, day: string;
const anon: DB = createClient(url, pub, opts);

beforeAll(async () => {
  [a, b, admin] = await Promise.all([member("a"), member("b"), member("admin")]);
  await root.from("users").update({ role: "admin" }).eq("id", admin.id);
  day = (await a.db.from("program_days").select("id, workout_programs!inner(slug)").eq("workout_programs.slug", "beginner-full-body").eq("day_index", 0).single()).data!.id;
});
afterAll(async () => { await Promise.all(made.map((id) => root.auth.admin.deleteUser(id))); });

describe("accounts", () => {
  it("creates account and profile rows on sign-up, private by default to strangers' stats", async () => {
    const { data } = await a.db.from("profiles").select("visibility, onboarded_at").eq("id", a.id).single();
    expect(data).toEqual({ visibility: "followers", onboarded_at: null });
  });
  it("hides account rows from other members and from anonymous visitors", async () => {
    expect((await b.db.from("users").select("id").eq("id", a.id)).data).toEqual([]);
    expect((await admin.db.from("users").select("id").eq("id", a.id)).data).toEqual([]);
    expect((await anon.from("users").select("id")).error).toBeTruthy();
    expect((await anon.from("profiles").select("id")).error).toBeTruthy();
  });
  it("does not let members promote themselves", async () => {
    expect((await a.db.from("users").update({ role: "admin" }).eq("id", a.id)).error).toBeTruthy();
    expect((await a.db.rpc("admin_set_member", { p_member: b.id, p_role: "admin", p_status: "active" })).error).toBeTruthy();
    expect((await a.db.rpc("admin_analytics")).error).toBeTruthy();
    expect((await a.db.rpc("admin_list_members", {})).error).toBeTruthy();
  });
});

describe("private fitness data", () => {
  it("keeps weight, measurements, food and photos owner-only", async () => {
    expect((await a.db.from("weight_records").insert({ user_id: a.id, weight_kg: 80 })).error).toBeNull();
    for (const t of ["weight_records", "body_measurements", "nutrition_records", "progress_photos", "coach_messages", "workout_sets"] as const) {
      expect((await b.db.from(t).select("*").eq("user_id", a.id)).data).toEqual([]);
      expect((await admin.db.from(t).select("*").eq("user_id", a.id)).data).toEqual([]);
    }
    expect((await b.db.from("weight_records").insert({ user_id: a.id, recorded_on: "2026-01-01", weight_kg: 1 + 80 })).error).toBeTruthy();
  });
  it("keeps progress photo files owner-only", async () => {
    const file = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }), path = `${a.id}/p.png`;
    expect((await a.db.storage.from("progress-photos").upload(path, file)).error).toBeNull();
    expect((await b.db.storage.from("progress-photos").createSignedUrl(path, 60)).error).toBeTruthy();
    expect((await admin.db.storage.from("progress-photos").download(path)).error).toBeTruthy();
    expect((await b.db.storage.from("progress-photos").upload(`${a.id}/evil.png`, file)).error).toBeTruthy();
    expect((await a.db.storage.from("progress-photos").createSignedUrl(path, 60)).error).toBeNull();
    await a.db.storage.from("progress-photos").remove([path]);
  });
});

describe("workouts", () => {
  it("runs the whole lifecycle and computes totals in the database", async () => {
    expect((await a.db.from("program_enrollments").insert({ user_id: a.id, program_id: (await a.db.from("workout_programs").select("id").eq("slug", "beginner-full-body").single()).data!.id })).error).toBeNull();
    const id = (await a.db.rpc("start_workout", { p_day_id: day })).data!;
    expect((await a.db.rpc("start_workout", { p_day_id: day })).data).toBe(id); // only one open workout
    expect((await a.db.rpc("finish_workout", { p_session_id: id })).error?.message).toMatch(/at least one set/);
    const sets = (await a.db.from("workout_sets").select("id").eq("session_id", id)).data!;
    expect(sets.length).toBe(15);
    await a.db.from("workout_sets").update({ reps: 10, weight_kg: 20, completed_at: new Date().toISOString() }).eq("id", sets[0].id);
    expect((await b.db.rpc("finish_workout", { p_session_id: id })).error).toBeTruthy();
    await a.db.rpc("pause_workout", { p_session_id: id });
    await a.db.rpc("resume_workout", { p_session_id: id });
    expect((await a.db.rpc("finish_workout", { p_session_id: id })).error).toBeNull();
    const done = (await a.db.from("workout_sessions").select("*, workout_sets(id)").eq("id", id).single()).data!;
    expect(done).toMatchObject({ status: "completed", volume_kg: 200 });
    expect(done.workout_sets.length).toBe(1);
    expect((await a.db.from("program_enrollments").select("sessions_completed").single()).data!.sessions_completed).toBe(1);
  });
  it("rejects forged results", async () => {
    expect((await a.db.from("workout_sessions").insert({ user_id: a.id, name: "fake", status: "completed", volume_kg: 99999 })).error).toBeTruthy();
    expect((await a.db.from("workout_sessions").update({ volume_kg: 99999 }).eq("user_id", a.id)).error).toBeTruthy();
    expect((await a.db.from("program_enrollments").update({ sessions_completed: 99 }).eq("user_id", a.id)).error).toBeTruthy();
  });
  it("only shares statistics the member allows", async () => {
    expect((await b.db.rpc("member_stats", { p_member: a.id })).data).toEqual([]);
    await a.db.from("profiles").update({ visibility: "public", stats_visibility: "public" }).eq("id", a.id);
    expect((await b.db.rpc("member_stats", { p_member: a.id })).data?.[0].workouts).toBe(1);
    await a.db.from("profiles").update({ visibility: "followers", stats_visibility: "followers" }).eq("id", a.id);
  });
});

describe("community", () => {
  it("respects post visibility, follow approval and moderation", async () => {
    const add = (visibility: "public" | "followers" | "private", body: string) => a.db.from("community_posts").insert({ author_id: a.id, body, visibility }).select("id").single();
    const p = (await add("followers", "for followers")).data!.id; await add("private", "just me"); await add("public", "public, but the profile is not");
    const seen = async (who: typeof b) => (await who.db.from("community_posts").select("body").eq("author_id", a.id)).data!.map((x) => x.body).sort();
    expect(await seen(b)).toEqual([]);
    expect((await b.db.from("likes").insert({ post_id: p, user_id: b.id })).error).toBeTruthy();
    await b.db.from("followers").insert({ follower_id: b.id, following_id: a.id, status: "accepted" });
    expect((await b.db.from("followers").select("status").eq("follower_id", b.id).single()).data!.status).toBe("pending");
    expect((await b.db.from("followers").update({ status: "accepted" }).eq("follower_id", b.id).select()).data).toEqual([]);
    expect(await seen(b)).toEqual([]);
    await a.db.from("followers").update({ status: "accepted" }).eq("follower_id", b.id);
    expect(await seen(b)).toEqual(["for followers", "public, but the profile is not"]);
    expect((await b.db.from("likes").insert({ post_id: p, user_id: b.id })).error).toBeNull();
    expect((await b.db.from("community_posts").insert({ author_id: a.id, body: "impersonation" })).error).toBeTruthy();
    expect((await a.db.rpc("admin_moderate_post", { p_post: p, p_hidden: true })).error).toBeTruthy();
    expect((await admin.db.rpc("admin_moderate_post", { p_post: p, p_hidden: true })).error).toBeNull();
    expect(await seen(b)).toEqual(["public, but the profile is not"]);
    expect((await a.db.from("community_posts").update({ is_hidden: false }).eq("id", p)).error).toBeTruthy();
  });
  it("blocks suspended accounts from publishing and hides them", async () => {
    await admin.db.rpc("admin_set_member", { p_member: b.id, p_role: "member", p_status: "suspended" });
    expect((await b.db.from("community_posts").insert({ author_id: b.id, body: "hi" })).error).toBeTruthy();
    expect((await a.db.from("profiles").select("id").eq("id", b.id)).data).toEqual([]);
    await admin.db.rpc("admin_set_member", { p_member: b.id, p_role: "member", p_status: "active" });
  });
  it("ranks challenge participants from recorded workouts and anonymizes private members", async () => {
    await a.db.rpc("ensure_weekly_challenge");
    const c = (await a.db.from("challenges").select("id").eq("metric", "volume").limit(1).single()).data!.id;
    await a.db.from("challenge_participants").insert({ challenge_id: c, user_id: a.id });
    await b.db.from("challenge_participants").insert({ challenge_id: c, user_id: b.id });
    await b.db.from("profiles").update({ visibility: "private" }).eq("id", b.id);
    const board = (await a.db.rpc("challenge_leaderboard", { p_challenge_id: c })).data!;
    expect(board.find((r) => r.user_id === a.id)?.score).toBe(200);
    expect(board.some((r) => r.user_id === b.id)).toBe(false);
    expect(board.some((r) => r.full_name === "Private member")).toBe(true);
  });
});

describe("library administration", () => {
  it("is limited to admins, in the database and in storage", async () => {
    const row = { slug: `t-${stamp}`, name: "Test", category_slug: "chest", target_muscle: "Chest", reps_min: 5, reps_max: 8 };
    expect((await a.db.from("exercises").insert(row)).error).toBeTruthy();
    expect((await admin.db.from("exercises").insert(row)).error).toBeNull();
    expect((await admin.db.from("exercises").delete().eq("slug", row.slug)).error).toBeNull();
    const gif = new Blob([new Uint8Array([71, 73, 70])], { type: "image/gif" });
    expect((await a.db.storage.from("media").upload(`x-${stamp}.gif`, gif)).error).toBeTruthy();
    expect((await admin.db.storage.from("media").upload(`x-${stamp}.gif`, gif)).error).toBeNull();
    await admin.db.storage.from("media").remove([`x-${stamp}.gif`]);
  });
  it("lets members build personal workouts but not touch NEXFIT programs", async () => {
    expect((await a.db.from("workout_programs").insert({ name: "Sneaky official" })).error).toBeTruthy();
    const w = (await a.db.from("workout_programs").insert({ name: "Mine", owner_id: a.id }).select("id").single()).data!;
    expect((await a.db.from("program_days").insert({ program_id: w.id, day_index: 0, name: "Workout" })).error).toBeNull();
    expect((await b.db.from("workout_programs").select("id").eq("id", w.id)).data).toEqual([]);
    expect((await a.db.from("workout_programs").update({ name: "Hacked" }).eq("slug", "weight-loss").select()).data).toEqual([]);
  });
  it("seeds every exercise with a thumbnail and a video", async () => {
    const { data } = await anon.from("exercises").select("slug, exercise_media(kind)");
    expect(data!.length).toBeGreaterThanOrEqual(57);
    for (const x of data!) expect(new Set(x.exercise_media.map((m) => m.kind)), x.slug).toEqual(new Set(["thumbnail", "video", "image"]));
  });
});
