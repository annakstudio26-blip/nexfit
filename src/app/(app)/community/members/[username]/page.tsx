import { Lock } from "lucide-react";
import { notFound } from "next/navigation";
import { FollowButton, Post } from "@/components/community";
import { Avatar, Empty, LinkButton, Stat } from "@/components/ui";
import { fromKg, weightUnit } from "@/lib/calc";
import { getFeed } from "@/lib/feed";
import { requireViewer } from "@/lib/session";
export const metadata = { title: "Member" };
export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const v = await requireViewer(), { username } = await params, { data: m, error } = await v.supabase.from("profiles").select("*").eq("username", username).maybeSingle();
  if (error) throw new Error(error.message);
  if (!m) notFound();
  const [stats, f, feed] = await Promise.all([v.supabase.rpc("member_stats", { p_member: m.id }), v.supabase.from("followers").select("status").eq("follower_id", v.id).eq("following_id", m.id).maybeSingle(), getFeed(v, { authors: [m.id] })]), s = stats.data?.[0], state = f.data?.status ?? "none", me = m.id === v.id;
  return (
    <div className="mx-auto max-w-3xl">
      <header className="flex flex-wrap items-center gap-5"><Avatar path={m.avatar_path} name={m.full_name} size={80} /><div className="min-w-0 flex-1 basis-48"><h1 className="display text-3xl">{m.full_name}</h1><p className="text-muted">@{m.username}</p>{m.bio && <p className="mt-2 max-w-[60ch]">{m.bio}</p>}</div>{me ? <LinkButton href="/profile/settings" variant="outline">Edit profile</LinkButton> : <FollowButton id={m.id} name={m.full_name} state={state} />}</header>
      {s ? <dl className="stage mt-6 grid grid-cols-2 gap-5 p-6 sm:grid-cols-4"><Stat label="Workouts">{s.workouts}</Stat><Stat label="Active weeks">{s.active_weeks}</Stat><Stat label="Lifted">{Math.round(fromKg(s.volume_kg, v.units)).toLocaleString("en")} {weightUnit(v.units)}</Stat><Stat label="Followers">{s.followers}</Stat></dl> : <p className="mt-6 flex items-center gap-2 text-muted"><Lock className="size-4" aria-hidden />{m.full_name} keeps training statistics private.</p>}
      <section className="mt-10" aria-label="Posts">{feed.posts.length ? feed.posts.map((p) => <Post key={p.id} p={p} me={v.id} units={v.units} />) : <Empty icon={Lock} title={me ? "You have not posted yet" : "No posts you can see"}>{me ? "Share a workout from its summary page or write an update in the community." : m.visibility === "followers" && state !== "accepted" ? "This member shares with approved followers only." : "Posts will appear here when they share something with you."}</Empty>}</section>
    </div>
  );
}
