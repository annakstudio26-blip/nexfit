import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { avatarUrl } from "@/lib/media";

type Variant = "primary" | "dark" | "outline" | "quiet" | "danger" | "onDark";
const VARIANT: Record<Variant, string> = {
  primary: "bg-pistachio text-ink hover:bg-pistachio-hover",
  dark: "bg-ink text-paper hover:bg-graphite",
  outline: "border border-[#b9beb3] bg-white text-ink hover:border-ink",
  quiet: "text-ink hover:bg-black/5",
  danger: "border border-danger/40 bg-white text-danger hover:bg-danger-soft",
  onDark: "border border-white/25 text-paper hover:border-white/60",
};
export const btn = (variant: Variant = "primary", size: "sm" | "md" | "lg" = "md", extra?: string) =>
  clsx("inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors disabled:opacity-50",
    { sm: "min-h-9 px-3 text-sm", md: "min-h-11 px-4", lg: "min-h-13 px-6 text-base" }[size], VARIANT[variant], extra);

export function LinkButton({ variant, size, className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  return <Link {...props} className={btn(variant, size, className as string)} />;
}

/** The mark: an X made of two limbs, one of them working. */
export function Mark({ className }: { className?: string }) {
  return <svg viewBox="0 0 32 32" className={className} aria-hidden><path d="M7 26 25 6" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" /><path d="M7 6 12.2 11.8M19.8 20.2 25 26" stroke="var(--color-pistachio)" strokeWidth="6.5" strokeLinecap="round" /></svg>;
}
export const Logo = ({ className }: { className?: string }) => (
  <span className={clsx("inline-flex items-center gap-2", className)}><Mark className="size-6" /><span className="display text-xl tracking-[-0.02em]">NEXFIT</span></span>
);

export function PageHeader({ title, children, intro }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div><h1 className="display text-3xl sm:text-4xl">{title}</h1>{intro && <p className="mt-2 max-w-[62ch] text-muted">{intro}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}
export function Section({ title, action, children, className, id }: { title: string; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return <section className={clsx("mt-10", className)} id={id}><div className="mb-4 flex items-center justify-between gap-4"><h2 className="title text-xl">{title}</h2>{action}</div>{children}</section>;
}
export const textLink = "font-semibold text-moss underline decoration-moss/40 underline-offset-4 hover:decoration-moss";

export function Avatar({ path, name, size = 40, className }: { path: string | null; name: string; size?: number; className?: string }) {
  const url = avatarUrl(path);
  return url
    ? <Image src={url} alt="" width={size} height={size} className={clsx("shrink-0 rounded-full bg-line object-cover", className)} style={{ width: size, height: size }} />
    : <span aria-hidden className={clsx("grid shrink-0 place-items-center rounded-full bg-pistachio font-bold text-ink", className)} style={{ width: size, height: size, fontSize: size * 0.4 }}>{(name.trim()[0] ?? "N").toUpperCase()}</span>;
}
export const Tag = ({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "dark" | "green" | "danger" }) => (
  <span className={clsx("inline-flex items-center rounded-md px-2 py-0.5 text-[0.8125rem] font-medium", { light: "bg-black/6 text-ink", dark: "bg-white/12 text-paper", green: "bg-pistachio text-ink", danger: "bg-danger-soft text-danger" }[tone])}>{children}</span>
);
export function Empty({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-stage border border-dashed border-[#b9beb3] p-6 sm:p-8">
      <Icon className="size-6 text-moss" aria-hidden /><div><p className="title text-lg">{title}</p>{children && <p className="mt-1 max-w-[60ch] text-muted">{children}</p>}</div>{action}
    </div>
  );
}
export function Meter({ label, value, max, text, dark, className }: { label: string; value: number; max: number; text?: string; dark?: boolean; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3"><span className={dark ? "text-paper/75" : "text-muted"}>{label}</span><span className="num font-semibold">{text ?? `${Math.round(value)} / ${Math.round(max)}`}</span></div>
      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Math.round(max)} aria-valuenow={Math.round(Math.min(value, max))} className={clsx("h-2 overflow-hidden rounded-full", dark ? "bg-white/14" : "bg-black/10")}>
        <div className={clsx("h-full rounded-full transition-[width] duration-500", dark ? "bg-pistachio" : "bg-moss")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
export function Ring({ value, size = 132, children }: { value: number; size?: number; children: ReactNode }) {
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden><circle cx="50" cy="50" r={r} fill="none" stroke="rgb(255 255 255 / .14)" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-pistachio)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(c * Math.min(100, Math.max(0, value))) / 100} ${c}`} opacity={value > 0 ? 1 : 0} /></svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}
export const Stat = ({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) => (
  <div><dt className="text-sm opacity-70">{label}</dt><dd className="num mt-0.5 text-2xl font-bold">{children}</dd>{note && <dd className="mt-0.5 text-sm opacity-70">{note}</dd>}</div>
);
export function PageSkeleton() {
  return <div aria-busy="true" aria-label="Loading"><div className="skeleton h-10 w-64" /><div className="skeleton mt-8 h-64 !rounded-stage" /><div className="mt-8 grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-40" />)}</div></div>;
}
