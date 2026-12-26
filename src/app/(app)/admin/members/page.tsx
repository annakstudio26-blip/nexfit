import { Search } from "lucide-react";
import Link from "next/link";
import { setMember } from "@/actions/admin";
import { ActionButton } from "@/components/form";
import { Avatar, btn, LinkButton, Tag } from "@/components/ui";
import { plural, shortDate } from "@/lib/labels";
import { must, requireAdmin } from "@/lib/session";
const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const v = await requireAdmin(), sp = await searchParams, q = (sp.q ?? "").trim().slice(0, 80), page = Math.max(1, Number.parseInt(sp.page ?? "1") || 1);
  const list = must(await v.supabase.rpc("admin_list_members", { p_search: q, p_limit: SIZE, p_offset: (page - 1) * SIZE })), total = list[0]?.total ?? 0, to = (n: number) => `/admin/members?${new URLSearchParams({ ...(q && { q }), page: String(n) })}`;
  return (
    <><form role="search" className="mb-5 flex max-w-xl gap-2"><div className="relative flex-1"><Search className="absolute top-3.5 left-3.5 size-5 text-muted" aria-hidden /><input name="q" type="search" defaultValue={q} aria-label="Search members" placeholder="Name, username or e-mail" className="field !pl-11" /></div><button className={btn("dark")}>Search</button></form>
      {list.length ? <><p className="mb-2 text-muted">{plural(total, "member")}</p><ul className="border-t border-line">{list.map((m) => <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3"><Avatar path={m.avatar_path} name={m.full_name} /><div className="min-w-0 flex-1 basis-64"><p className="flex flex-wrap items-center gap-2 font-semibold"><Link href={`/community/members/${m.username}`} className="hover:underline">{m.full_name}</Link>{m.role === "admin" && <Tag tone="green">Admin</Tag>}{m.status === "suspended" && <Tag tone="danger">Suspended</Tag>}</p><p className="truncate text-sm text-muted">{m.email}, joined {shortDate(m.created_at.slice(0, 10))}, {plural(m.workouts, "workout")}</p></div>
        {m.id === v.id ? <span className="text-sm text-muted">You</span> : <div className="flex gap-2"><ActionButton action={setMember.bind(null, m.id, m.role === "admin" ? "member" : "admin", m.status)} confirm={m.role === "admin" ? `Remove admin access from ${m.full_name}?` : `Give ${m.full_name} full admin access?`}>{m.role === "admin" ? "Remove admin" : "Make admin"}</ActionButton><ActionButton variant={m.status === "active" ? "danger" : "outline"} action={setMember.bind(null, m.id, m.role, m.status === "active" ? "suspended" : "active")} confirm={m.status === "active" ? `Suspend ${m.full_name}? They will not be able to use NEXFIT.` : undefined}>{m.status === "active" ? "Suspend" : "Reactivate"}</ActionButton></div>}</li>)}</ul>
        <nav aria-label="Pages" className="mt-5 flex gap-2">{page > 1 && <LinkButton variant="outline" href={to(page - 1)}>Previous</LinkButton>}{page * SIZE < total && <LinkButton variant="outline" href={to(page + 1)}>Next</LinkButton>}</nav></> : <p className="text-muted">No member matches.</p>}</>
  );
}
