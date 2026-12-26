import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { dismissReports, moderatePost } from "@/actions/admin";
import { ActionButton } from "@/components/form";
import { Empty, Section, Tag } from "@/components/ui";
import { ago, plural } from "@/lib/labels";
import { must, requireAdmin } from "@/lib/session";
const FIELDS = "id, body, kind, is_hidden, visibility, media_path, media_type, created_at, profiles!community_posts_author_id_fkey(username, full_name), post_reports(reason)";
export default async function Page() {
  const v = await requireAdmin(), ids = [...new Set(must(await v.supabase.from("post_reports").select("post_id").limit(200)).map((r) => r.post_id))];
  const [reported, recent] = await Promise.all([ids.length ? v.supabase.from("community_posts").select(FIELDS).in("id", ids).then(must) : [], v.supabase.from("community_posts").select(FIELDS).order("created_at", { ascending: false }).limit(40).then(must)]);
  const paths = [...new Set([...reported, ...recent].flatMap((p) => p.media_path ?? []))], signed = paths.length ? must(await v.supabase.storage.from("post-media").createSignedUrls(paths, 1800)) : [], url = new Map(signed.map((s) => [s.path, s.signedUrl]));
  const row = (p: (typeof recent)[number]) => (
    <li key={p.id} className="grid gap-3 border-b border-line py-4 sm:grid-cols-[1fr_auto]"><div className="min-w-0"><p className="flex flex-wrap items-center gap-2"><Link href={`/community/members/${p.profiles?.username}`} className="font-semibold hover:underline">{p.profiles?.full_name}</Link><span className="text-sm text-muted">{ago(p.created_at)}</span>{p.is_hidden && <Tag tone="danger">Hidden</Tag>}{p.visibility !== "public" && <Tag>Not public</Tag>}</p><p className="mt-1 max-w-[70ch] break-words whitespace-pre-wrap">{p.body || (p.kind === "workout" ? "Shared a workout" : "No text")}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- signed URL under review */}
      {p.media_path && url.get(p.media_path) && (p.media_type === "video" ? <video src={url.get(p.media_path)!} controls preload="metadata" className="mt-3 max-h-60 rounded-[14px]" /> : <img src={url.get(p.media_path)!} alt="Attached photo" loading="lazy" className="mt-3 max-h-60 rounded-[14px]" />)}
      {p.post_reports.length > 0 && <ul className="mt-3 rounded-control bg-danger-soft px-4 py-2 text-danger">{p.post_reports.map((r, i) => <li key={i}>{r.reason}</li>)}</ul>}</div>
      <div className="flex items-start gap-2">{p.post_reports.length > 0 && <ActionButton action={dismissReports.bind(null, p.id)}>Keep post</ActionButton>}<ActionButton variant={p.is_hidden ? "outline" : "danger"} action={moderatePost.bind(null, p.id, !p.is_hidden)}>{p.is_hidden ? "Restore" : "Hide post"}</ActionButton></div></li>);
  return <><h2 className="title mb-3 text-xl">{reported.length ? `${plural(reported.length, "reported post")}` : "Reports"}</h2>{reported.length ? <ul className="border-t border-line">{reported.map(row)}</ul> : <Empty icon={ShieldCheck} title="No open reports">Posts that members report appear here with their reasons.</Empty>}<Section title="Recent posts">{recent.length ? <ul className="border-t border-line">{recent.map(row)}</ul> : <p className="text-muted">Nobody has posted yet.</p>}</Section></>;
}
