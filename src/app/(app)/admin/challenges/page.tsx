import { deleteChallenge } from "@/actions/admin";
import { ImageSlot } from "@/components/admin";
import { ChallengeModal } from "@/components/admin-challenge";
import { ActionButton } from "@/components/form";
import { Tag } from "@/components/ui";
import { METRICS, plural, shortDate } from "@/lib/labels";
import { must, requireAdmin } from "@/lib/session";
export default async function Page() {
  const v = await requireAdmin(), [list, counts] = await Promise.all([v.supabase.from("challenges").select("*").order("ends_on", { ascending: false }).then(must), v.supabase.rpc("challenge_counts").then(must)]), n = new Map(counts.map((c) => [c.challenge_id, c.participants]));
  return <><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><p className="max-w-[60ch] text-muted">A weekly competition is created every Monday by itself. Scores come from finished workouts.</p><ChallengeModal c={null} /></div><ul className="border-t border-line">{list.map((c) => <li key={c.id} className="grid gap-4 border-b border-line py-5 md:grid-cols-[12rem_1fr_auto]"><ImageSlot where="challenge" id={c.id} path={c.image_path} label={c.title} /><div><p className="flex flex-wrap items-center gap-2 font-semibold">{c.title}{c.is_weekly && <Tag>Weekly</Tag>}{c.ends_on < v.today && <Tag>Finished</Tag>}</p><p className="max-w-[60ch] text-muted">{c.description}</p><p className="num mt-1 text-sm">{c.target.toLocaleString("en")} {METRICS[c.metric].unit}, {shortDate(c.starts_on)} to {shortDate(c.ends_on)}, {plural(n.get(c.id) ?? 0, "participant")}</p></div><div className="flex items-start gap-2"><ChallengeModal c={c} /><ActionButton variant="danger" action={deleteChallenge.bind(null, c.id)} confirm={`Delete “${c.title}” and its leaderboard?`}>Delete</ActionButton></div></li>)}</ul></>;
}
