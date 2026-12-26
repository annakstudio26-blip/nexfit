import { Settings, UserMinus } from "lucide-react";
import Link from "next/link";
import { logout } from "@/actions/auth";
import { answerFollower } from "@/actions/community";
import { ActionButton } from "@/components/form";
import { Avatar, btn, LinkButton, Section, Stat, textLink } from "@/components/ui";
import { age, formatHeight, fromKg, weightUnit } from "@/lib/calc";
import { DIETS, GOALS, LEVELS, LOCATIONS, VISIBILITY } from "@/lib/labels";
import { currentWeight } from "@/lib/queries";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Profile" };
export default async function Page() {
  const v = await requireViewer(), u = v.units, w = weightUnit(u), g = v.goals;
  const [stats, kg, followers] = await Promise.all([v.supabase.rpc("member_stats", { p_member: v.id }).then(must), currentWeight(v), v.supabase.from("followers").select("follower_id, profiles!followers_follower_id_fkey(username, full_name, avatar_path)").eq("following_id", v.id).eq("status", "accepted").limit(100).then(must)]), s = stats[0];
  const rows: [string, string][] = [["Age", `${age(v.account.date_of_birth!, v.today)}`], ["Height", formatHeight(v.account.height_cm!, u)], ["Weight", `${fromKg(kg.weight_kg, u)} ${w}`], ["Target weight", `${fromKg(g.target_weight_kg, u)} ${w}`], ["Goal", GOALS[g.goal]], ["Level", LEVELS[g.level]], ["Trains at", LOCATIONS[g.location]], ["Schedule", `${g.days_per_week} days a week, ${g.session_minutes} min`], ["Diet", DIETS[g.diet as keyof typeof DIETS] ?? g.diet], ["Avoids", g.food_restrictions.join(", ") || "Nothing"]];
  return (
    <>
      <header className="flex flex-wrap items-center gap-5"><Avatar path={v.profile.avatar_path} name={v.profile.full_name} size={80} /><div className="min-w-0 flex-1 basis-48"><h1 className="display text-3xl sm:text-4xl">{v.profile.full_name}</h1><p className="text-muted">@{v.profile.username}</p>{v.profile.bio && <p className="mt-2 max-w-[60ch]">{v.profile.bio}</p>}</div><LinkButton href="/profile/settings" variant="primary"><Settings className="size-4" aria-hidden />Edit profile</LinkButton></header>
      <dl className="stage mt-7 grid grid-cols-2 gap-6 p-6 sm:grid-cols-4"><Stat label="Workouts">{s.workouts}</Stat><Stat label="Active weeks">{s.active_weeks}</Stat><Stat label="Followers">{s.followers}</Stat><Stat label="Following">{s.following}</Stat></dl>
      <div className="grid gap-x-12 lg:grid-cols-2">
        <Section title="About me" action={<span className="text-sm text-muted">Only you see this</span>}><dl className="border-t border-line">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-6 border-b border-line py-2.5"><dt className="text-muted">{a}</dt><dd className="num text-right font-semibold">{b}</dd></div>)}</dl></Section>
        <div><Section title="Privacy"><dl className="border-t border-line">{[["Profile", v.profile.visibility], ["Workout totals", v.profile.stats_visibility]].map(([a, b]) => <div key={a} className="flex justify-between border-b border-line py-2.5"><dt className="text-muted">{a}</dt><dd className="font-semibold">{VISIBILITY[b as keyof typeof VISIBILITY]}</dd></div>)}</dl><p className="mt-3 flex flex-wrap gap-4"><Link href="/profile/settings#privacy" className={textLink}>Change privacy</Link><Link href={`/community/members/${v.profile.username}`} className={textLink}>See my public profile</Link></p></Section>
          <Section title="Followers">{followers.length ? <ul className="max-h-80 overflow-y-auto border-t border-line">{followers.map((f) => <li key={f.follower_id} className="flex items-center gap-3 border-b border-line py-2.5"><Avatar path={f.profiles?.avatar_path ?? null} name={f.profiles?.full_name ?? "Member"} size={36} /><span className="flex-1 font-semibold">{f.profiles ? <Link href={`/community/members/${f.profiles.username}`} className="hover:underline">{f.profiles.full_name}</Link> : "Private member"}</span><ActionButton variant="none" className="grid size-10 place-items-center text-muted hover:text-danger" action={answerFollower.bind(null, f.follower_id, false)} confirm="Remove this follower? They will no longer see your followers-only posts." aria-label={`Remove ${f.profiles?.full_name ?? "follower"}`}><UserMinus className="size-4" aria-hidden /></ActionButton></li>)}</ul> : <p className="text-muted">Nobody follows you yet. Posting a workout is a good start.</p>}</Section></div>
      </div>
      <form action={logout} className="mt-10"><button className={btn("outline")}>Log out</button></form>
    </>
  );
}
