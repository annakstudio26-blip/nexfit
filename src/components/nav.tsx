"use client";
import clsx from "clsx";
import { ChartLine, Dumbbell, House, MessageCircle, Shield, UserRound, Users, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./ui";

const main = [["/home", "Home", House], ["/workouts", "Workouts", Dumbbell], ["/nutrition", "Nutrition", Utensils], ["/progress", "Progress", ChartLine], ["/community", "Community", Users], ["/profile", "Profile", UserRound]] as const;
export function Sidebar({ admin }: { admin: boolean }) {
  const path = usePathname(), extra = [["/coach", "Coach", MessageCircle], ...(admin ? [["/admin", "Admin", Shield] as const] : [])] as const;
  const item = ([href, label, Icon]: (typeof main)[number] | (typeof extra)[number]) => {
    const on = path === href || path.startsWith(`${href}/`);
    return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={clsx("flex min-h-11 items-center gap-3 rounded-control px-3 font-semibold transition-colors", on ? "bg-pistachio text-ink" : "text-paper/75 hover:bg-white/8 hover:text-paper")}><Icon className="size-5" aria-hidden />{label}</Link></li>;
  };
  return (
    <aside className="on-dark sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-ink p-4 text-paper lg:flex">
      <Link href="/home" aria-label="NEXFIT, home" className="mb-8 px-2 pt-2"><Logo /></Link>
      <nav aria-label="Main" className="flex flex-1 flex-col justify-between"><ul className="grid gap-1">{main.map(item)}</ul><ul className="grid gap-1 border-t border-white/12 pt-3">{extra.map(item)}</ul></nav>
    </aside>
  );
}
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="on-dark fixed inset-x-0 bottom-0 z-30 bg-ink pb-[env(safe-area-inset-bottom)] text-paper lg:hidden"><ul className="mx-auto grid max-w-xl grid-cols-6">{main.map(([href, label, Icon]) => {
      const on = path === href || path.startsWith(`${href}/`);
      return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={clsx("flex min-h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold", on ? "text-pistachio" : "text-paper/70")}><Icon className="size-[1.375rem]" aria-hidden />{label}</Link></li>;
    })}</ul></nav>
  );
}
export function TopBar({ admin }: { admin: boolean }) {
  return <header className="on-dark sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-2.5 text-paper lg:hidden"><Link href="/home" aria-label="NEXFIT, home"><Logo /></Link><div className="flex">{admin && <Link href="/admin" aria-label="Admin" className="grid size-11 place-items-center"><Shield className="size-5" aria-hidden /></Link>}<Link href="/coach" aria-label="Coach" className="grid size-11 place-items-center"><MessageCircle className="size-5" aria-hidden /></Link></div></header>;
}
/** Section tabs that are real links. */
export function Tabs({ items, label }: { items: [string, string][]; label: string }) {
  const path = usePathname();
  return <nav aria-label={label} className="-mx-4 mb-8 overflow-x-auto px-4"><ul className="flex w-max min-w-full gap-6 border-b border-line">{items.map(([href, t]) => { const on = path === href; return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={clsx("-mb-px block border-b-[3px] py-2.5 font-semibold", on ? "border-ink" : "border-transparent text-muted hover:text-ink")}>{t}</Link></li>; })}</ul></nav>;
}
