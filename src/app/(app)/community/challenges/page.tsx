import { Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { joinChallenge } from "@/actions/community";
import { CommunityTabs } from "@/components/community-tabs";
import { ActionButton } from "@/components/form";
import { Empty, PageHeader, Section, Tag } from "@/components/ui";
import { METRICS, plural, shortDate } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Challenges" };
export default async function Page() {
  const v = await requireViewer(); await v.supabase.rpc("ensure_weekly_challenge");
  const [all, joined, counts] = await Promise.all([v.supabase.from("challenges").select("*").order("ends_on", { ascending: false }).limit(40).then(must), v.supabase.from("challenge_participants").select("challenge_id").eq("user_id", v.id).then(must), v.supabase.rpc("challenge_counts").then(must)]);
  const mine = new Set(joined.map((j) => j.challenge_id)), n = new Map(counts.map((c) => [c.challenge_id, c.participants])), live = all.filter((c) => c.ends_on >= v.today).sort((a, b) => a.ends_on.localeCompare(b.ends_on)), past = all.filter((c) => c.ends_on < v.today);
  const row = (c: (typeof all)[number]) => (
    <li key={c.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-5">{c.image_path && <div className="relative aspect-[4/3] w-28 overflow-hidden rounded-[14px] bg-charcoal"><Image src={mediaUrl(c.image_path)} alt="" fill sizes="112px" className="object-cover" /></div>}
      <div className="min-w-0 flex-1 basis-64"><p className="mb-1 flex flex-wrap items-center gap-2"><Link href={`/community/challenges/${c.id}`} className="title text-lg hover:underline">{c.title}</Link>{c.is_weekly && <Tag tone="green">Weekly competition</Tag>}</p><p className="max-w-[60ch] text-muted">{c.description}</p><p className="num mt-1 text-sm">Goal {c.target.toLocaleString("en")} {METRICS[c.metric].unit}. {c.starts_on > v.today ? `Starts ${shortDate(c.starts_on)}` : c.ends_on < v.today ? `Ended ${shortDate(c.ends_on)}` : `Ends ${shortDate(c.ends_on)}`}. {plural(n.get(c.id) ?? 0, "participant")}</p></div>
      {c.ends_on >= v.today && (mine.has(c.id) ? <ActionButton size="md" action={joinChallenge.bind(null, c.id, false)}>Leave</ActionButton> : <ActionButton size="md" variant="primary" action={joinChallenge.bind(null, c.id, true)}>Join challenge</ActionButton>)}</li>);
  return <><PageHeader title="Community" /><CommunityTabs /><p className="text-muted">Scores come from the workouts you finish in NEXFIT. Nobody can type in a result.</p>{live.length ? <ul className="mt-4 border-t border-ink">{live.map(row)}</ul> : <div className="mt-4"><Empty icon={Trophy} title="No challenge is running">A new weekly competition starts every Monday.</Empty></div>}{past.length > 0 && <Section title="Finished"><ul className="border-t border-line">{past.map(row)}</ul></Section>}</>;
}
