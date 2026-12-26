import { Users } from "lucide-react";
import Link from "next/link";
import { answerFollower, joinChallenge } from "@/actions/community";
import { olderLink, Post, PostForm } from "@/components/community";
import { CommunityTabs } from "@/components/community-tabs";
import { ActionButton, Modal } from "@/components/form";
import { Avatar, Empty, LinkButton, PageHeader, textLink } from "@/components/ui";
import { getFeed } from "@/lib/feed";
import { plural, shortDate } from "@/lib/labels";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Community" };
export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string; before?: string }> }) {
  const v = await requireViewer(), { show, before } = await searchParams, all = show !== "following";
  await v.supabase.rpc("ensure_weekly_challenge");
  const [follows, requests, challenges, joined] = await Promise.all([
    v.supabase.from("followers").select("following_id").eq("follower_id", v.id).eq("status", "accepted").then(must), v.supabase.from("followers").select("follower_id, profiles!followers_follower_id_fkey(username, full_name, avatar_path)").eq("following_id", v.id).eq("status", "pending").then(must),
    v.supabase.from("challenges").select("*").lte("starts_on", v.today).gte("ends_on", v.today).order("ends_on").limit(4).then(must), v.supabase.from("challenge_participants").select("challenge_id").eq("user_id", v.id).then(must)]);
  const { posts, older } = await getFeed(v, { authors: all ? undefined : [v.id, ...follows.map((f) => f.following_id)], before }), mine = new Set(joined.map((j) => j.challenge_id));
  const tab = (on: boolean) => `min-h-10 inline-flex items-center rounded-control px-4 font-semibold ${on ? "bg-ink text-paper" : "text-muted hover:text-ink"}`;
  return (
    <>
      <PageHeader title="Community"><Modal trigger="Write a post" variant="primary" title="New post"><PostForm userId={v.id} /></Modal></PageHeader><CommunityTabs />
      <div className="grid gap-12 lg:grid-cols-[1.7fr_1fr]">
        <section aria-label="Feed"><nav aria-label="Filter posts" className="mb-6 inline-flex rounded-xl bg-black/6 p-1"><Link href="/community" aria-current={all ? "page" : undefined} className={tab(all)}>Everyone</Link><Link href="/community?show=following" aria-current={!all ? "page" : undefined} className={tab(!all)}>Following</Link></nav>
          {posts.length ? posts.map((p) => <Post key={p.id} p={p} me={v.id} units={v.units} />) : <Empty icon={Users} title={before ? "No older posts" : all ? "Be the first to post" : "Nothing from people you follow yet"} action={<LinkButton href="/community/members" variant="dark">Find members</LinkButton>}>Follow people who train like you to fill this feed.</Empty>}
          {older && <Link className={`${olderLink} mt-6`} href={`/community?${new URLSearchParams({ ...(all ? {} : { show: "following" }), before: older })}`}>Show older posts</Link>}</section>
        <aside className="grid content-start gap-8 max-lg:row-start-1">
          {requests.length > 0 && <section><h2 className="title mb-3 text-lg">Follow requests</h2><ul className="border-t border-line">{requests.map((r) => <li key={r.follower_id} className="flex items-center gap-3 border-b border-line py-3"><Avatar path={r.profiles?.avatar_path ?? null} name={r.profiles?.full_name ?? "Member"} /><span className="min-w-0 flex-1 truncate font-semibold">{r.profiles?.full_name ?? "Private member"}</span><ActionButton variant="dark" action={answerFollower.bind(null, r.follower_id, true)}>Accept</ActionButton><ActionButton variant="quiet" action={answerFollower.bind(null, r.follower_id, false)}>Decline</ActionButton></li>)}</ul></section>}
          <section className="stage on-dark p-5"><div className="flex items-center justify-between"><h2 className="title text-lg">Running challenges</h2><Link href="/community/challenges" className="font-semibold text-pistachio underline underline-offset-4">All</Link></div><ul className="mt-3 border-t border-white/12">{challenges.map((c) => <li key={c.id} className="flex items-center justify-between gap-3 border-b border-white/12 py-3 last:border-0 last:pb-0"><div><Link href={`/community/challenges/${c.id}`} className="font-semibold hover:underline">{c.title}</Link><p className="text-sm text-paper/70">Ends {shortDate(c.ends_on)}</p></div>{mine.has(c.id) ? <span className="text-sm text-pistachio">Joined</span> : <ActionButton variant="onDark" action={joinChallenge.bind(null, c.id, true)} aria-label={`Join ${c.title}`}>Join</ActionButton>}</li>)}</ul>{!challenges.length && <p className="pt-3 text-paper/75">No challenge is running right now.</p>}</section>
          <p className="text-muted max-lg:hidden">You follow {plural(follows.length, "member")}. <Link className={textLink} href="/profile/settings#privacy">Choose who sees your profile</Link></p>
        </aside>
      </div>
    </>
  );
}
