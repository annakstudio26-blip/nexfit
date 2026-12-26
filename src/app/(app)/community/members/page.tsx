import { Search, UserSearch } from "lucide-react";
import Link from "next/link";
import { FollowButton } from "@/components/community";
import { CommunityTabs } from "@/components/community-tabs";
import { Avatar, btn, Empty, PageHeader } from "@/components/ui";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Members" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const v = await requireViewer(), q = ((await searchParams).q ?? "").trim().slice(0, 40), safe = q.replace(/[^\p{L}\p{N}_ .'-]/gu, "");
  let query = v.supabase.from("profiles").select("id, username, full_name, avatar_path, bio, visibility").neq("id", v.id).not("onboarded_at", "is", null).order("created_at", { ascending: false }).limit(50);
  if (safe) query = query.or(`username.ilike."%${safe}%",full_name.ilike."%${safe}%"`);
  const [members, follows] = await Promise.all([query.then(must), v.supabase.from("followers").select("following_id, status").eq("follower_id", v.id).then(must)]), state = new Map(follows.map((f) => [f.following_id, f.status]));
  return (
    <><PageHeader title="Community" /><CommunityTabs />
      <form role="search" className="mb-6 flex max-w-xl gap-2"><div className="relative flex-1"><Search className="absolute top-3.5 left-3.5 size-5 text-muted" aria-hidden /><input name="q" type="search" defaultValue={q} aria-label="Search members" placeholder="Search by name or username" className="field !pl-11" /></div><button className={btn("dark")}>Search</button></form>
      {members.length ? <ul className="grid gap-x-10 md:grid-cols-2">{members.map((m) => <li key={m.id} className="flex items-center gap-4 border-b border-line py-4"><Avatar path={m.avatar_path} name={m.full_name} size={52} /><div className="min-w-0 flex-1"><Link href={`/community/members/${m.username}`} className="font-semibold hover:underline">{m.full_name}</Link><p className="truncate text-sm text-muted">{m.bio || `@${m.username}`}</p></div><FollowButton id={m.id} name={m.full_name} state={state.get(m.id) ?? "none"} /></li>)}</ul>
        : <Empty icon={UserSearch} title={q ? `No member matches “${q}”` : "You are early"}>{q ? "Check the spelling, or ask for their exact username. Private profiles do not appear here." : "Other members will appear here once they join."}</Empty>}</>
  );
}
