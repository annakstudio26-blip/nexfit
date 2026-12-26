import clsx from "clsx";
import { notFound } from "next/navigation";
import { z } from "zod";
import { joinChallenge } from "@/actions/community";
import { ActionButton } from "@/components/form";
import { Avatar, Meter, Section } from "@/components/ui";
import { METRICS, plural, shortDate } from "@/lib/labels";
import { requireViewer } from "@/lib/session";
export const metadata = { title: "Challenge" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireViewer(), { id } = await params; if (!z.uuid().safeParse(id).success) notFound();
  const [{ data: c, error }, board] = await Promise.all([v.supabase.from("challenges").select("*").eq("id", id).maybeSingle(), v.supabase.rpc("challenge_leaderboard", { p_challenge_id: id })]);
  if (error || board.error) throw new Error((error ?? board.error)!.message);
  if (!c) notFound();
  const mine = board.data.find((r) => r.user_id === v.id), unit = METRICS[c.metric].unit, over = c.ends_on < v.today;
  return (
    <div className="mx-auto max-w-3xl"><section className="stage on-dark p-6 sm:p-8"><h1 className="display text-4xl">{c.title}</h1><p className="mt-3 text-paper/85">{c.description}</p><p className="num mt-2 text-paper/75">{shortDate(c.starts_on)} to {shortDate(c.ends_on)}, {plural(board.data.length, "participant")}</p>
      {mine && <Meter dark className="mt-6" label="Your progress" value={mine.score} max={c.target} text={`${mine.score.toLocaleString("en")} / ${c.target.toLocaleString("en")} ${unit}`} />}
      {!over && <ActionButton className="mt-6" size="lg" variant={mine ? "onDark" : "primary"} action={joinChallenge.bind(null, c.id, !mine)}>{mine ? "Leave challenge" : "Join challenge"}</ActionButton>}</section>
      <Section title={over ? "Final standings" : "Leaderboard"}>{board.data.length ? <ol className="border-t border-line">{board.data.map((r, i) => <li key={i} className={clsx("flex items-center gap-4 border-b border-line px-2 py-3", r.user_id === v.id && "bg-pistachio-soft")}><span className="num w-8 text-center text-lg font-bold">{r.place}</span><Avatar path={r.avatar_path} name={r.full_name} /><span className="flex-1 font-semibold">{r.full_name}{r.user_id === v.id && " (you)"}</span><span className="num font-semibold">{r.score.toLocaleString("en")} {unit}</span></li>)}</ol> : <p className="text-muted">Nobody has joined yet. Join to open the leaderboard.</p>}</Section></div>
  );
}
