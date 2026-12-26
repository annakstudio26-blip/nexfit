"use client";
import clsx from "clsx";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, use, useActionState, useEffect, useId, useRef, useState, useSyncExternalStore, useTransition, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState, FormAction } from "@/lib/action";
import { btn } from "./ui";

/* ---------- toasts ---------- */
type Toast = { id: number; text: string; bad?: boolean };
let toasts: Toast[] = []; let seq = 0;
const subs = new Set<() => void>(), none: Toast[] = [];
const publish = (t: Toast[]) => { toasts = t; subs.forEach((f) => f()); };
export function toast(text: string, bad = false) {
  const id = ++seq;
  publish([...toasts.slice(-2), { id, text, bad }]);
  setTimeout(() => publish(toasts.filter((t) => t.id !== id)), bad ? 7000 : 3500);
}
export function Toaster() {
  const list = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => toasts, () => none);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 lg:bottom-6">
      {list.map((t) => <p key={t.id} className="flex items-center gap-2 rounded-control bg-ink px-4 py-3 font-medium text-paper shadow-lg">{t.bad ? <CircleAlert className="size-5 text-[#ff9d91]" aria-hidden /> : <CircleCheck className="size-5 text-pistachio" aria-hidden />}{t.text}</p>)}
    </div>
  );
}

/* ---------- forms ---------- */
const Errors = createContext<Record<string, string>>({});
/** Form bound to a server action: keeps input on error, announces problems next to the fields, toasts success. */
export function ActionForm({ action, children, className, onDone, resetOnDone, ...rest }: { action: FormAction; children: ReactNode; className?: string; onDone?: (s: ActionState) => void; resetOnDone?: boolean } & Omit<ComponentProps<"form">, "action" | "children">) {
  const [state, run] = useActionState(action, {});
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null), cb = useRef(onDone);
  useEffect(() => { cb.current = onDone; });
  useEffect(() => {
    if (state.ok) { if (state.message) toast(state.message); if (resetOnDone) ref.current?.reset(); cb.current?.(state); ref.current?.closest("dialog")?.close(); }
    else if (state.error) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state, resetOnDone]);
  return (
    <form {...rest} ref={ref} className={className} noValidate={rest.noValidate} onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); start(() => run(fd)); }}>
      <Errors value={state.fields ?? {}}><Pending value={pending}>
        {state.error && !Object.keys(state.fields ?? {}).length && <FormError>{state.error}</FormError>}
        {children}
      </Pending></Errors>
    </form>
  );
}
export const FormError = ({ children }: { children: ReactNode }) => <p role="alert" className="mb-4 flex gap-2 rounded-control bg-danger-soft px-4 py-3 text-danger"><CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden /><span>{children}</span></p>;
const Pending = createContext(false);
export function Submit({ children, variant = "primary", size, className, ...rest }: { children: ReactNode } & Partial<{ variant: Parameters<typeof btn>[0]; size: Parameters<typeof btn>[1] }> & ComponentProps<"button">) {
  const status = useFormStatus(), pending = use(Pending) || status.pending;
  return <button type="submit" {...rest} disabled={pending || rest.disabled} className={btn(variant, size, className)}>{pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}{children}</button>;
}
type FieldProps = { label: string; hint?: ReactNode; suffix?: string; hideLabel?: boolean };
function Shell({ id, name, label, hint, hideLabel, children, className }: FieldProps & { id: string; name?: string; children: ReactNode; className?: string }) {
  const error = use(Errors)[name ?? ""];
  return (
    <div className={className}>
      <label htmlFor={id} className={clsx("mb-1.5 block font-medium", hideLabel && "sr-only")}>{label}</label>{children}
      {error ? <p id={`${id}-e`} className="mt-1.5 text-sm text-danger">{error}</p> : hint && <p id={`${id}-h`} className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}
const useAria = (id: string, name?: string, hint?: ReactNode) => { const bad = Boolean(use(Errors)[name ?? ""]); return { "aria-invalid": bad || undefined, "aria-describedby": bad ? `${id}-e` : hint ? `${id}-h` : undefined }; };
export function Input({ label, hint, suffix, hideLabel, className, ...p }: FieldProps & ComponentProps<"input">) {
  const id = useId(), aria = useAria(id, p.name, hint);
  return <Shell {...{ id, label, hint, hideLabel, className, name: p.name }}><div className="relative"><input id={id} {...aria} inputMode={p.type === "number" ? "decimal" : undefined} step={p.type === "number" ? "any" : undefined} {...p} className={clsx("field", suffix && "pr-14")} />{suffix && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-muted">{suffix}</span>}</div></Shell>;
}
export function Textarea({ label, hint, hideLabel, className, ...p }: FieldProps & ComponentProps<"textarea">) {
  const id = useId(), aria = useAria(id, p.name, hint);
  return <Shell {...{ id, label, hint, hideLabel, className, name: p.name }}><textarea id={id} rows={3} {...aria} {...p} className="field" /></Shell>;
}
export function Select({ label, hint, hideLabel, options, className, ...p }: FieldProps & { options: Record<string, string> | string[] } & ComponentProps<"select">) {
  const id = useId(), aria = useAria(id, p.name, hint);
  return <Shell {...{ id, label, hint, hideLabel, className, name: p.name }}><select id={id} {...aria} {...p} className="field appearance-auto">{(Array.isArray(options) ? options.map((o) => [o, o]) : Object.entries(options)).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Shell>;
}
/** Radio or checkbox group drawn as tappable options. */
export function Choices({ label, name, options, multiple, defaultValue, value, onChange, hint, columns, hideLabel }: { label: string; name: string; options: Record<string, string> | string[]; multiple?: boolean; defaultValue?: string | string[]; value?: string; onChange?: (v: string) => void; hint?: ReactNode; columns?: string; hideLabel?: boolean }) {
  const error = use(Errors)[name], list = Array.isArray(options) ? options.map((o) => [o, o]) : Object.entries(options);
  const isOn = (v: string) => (Array.isArray(defaultValue) ? defaultValue.includes(v) : defaultValue === v);
  return (
    <fieldset><legend className={clsx("mb-1.5 font-medium", hideLabel && "sr-only")}>{label}</legend>
      <div className={columns ?? "flex flex-wrap gap-2"}>{list.map(([v, l]) => (
        <label key={v} className="flex min-h-11 cursor-pointer items-center rounded-control border border-[#b9beb3] bg-white px-4 font-medium transition-colors hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-moss">
          <input type={multiple ? "checkbox" : "radio"} name={name} value={v} className="sr-only" {...(value !== undefined ? { checked: value === v, onChange: () => onChange?.(v) } : { defaultChecked: isOn(v), onChange: () => onChange?.(v) })} />{l}
        </label>))}</div>
      {error ? <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p> : hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
    </fieldset>
  );
}

/** One-tap server action. `confirm` asks first for anything that cannot be undone. */
export function ActionButton({ action, children, variant = "outline", size = "sm", confirm, className, onDone, ...rest }: { action: () => Promise<ActionState | void>; children: ReactNode; variant?: Parameters<typeof btn>[0] | "none"; size?: Parameters<typeof btn>[1]; confirm?: string; onDone?: () => void } & ComponentProps<"button">) {
  const [pending, start] = useTransition();
  return (
    <button type="button" {...rest} aria-busy={pending} disabled={pending || rest.disabled} className={variant === "none" ? className : btn(variant, size, className)}
      onClick={() => { if (confirm && !window.confirm(confirm)) return; start(async () => { const r = await action(); if (r?.error) toast(r.error, true); else { if (r?.message) toast(r.message); onDone?.(); } }); }}>
      {children}
    </button>
  );
}

export function Modal({ trigger, title, children, variant = "outline", size = "md", triggerClass, label, wide }: { trigger: ReactNode; title: string; children: ReactNode | ((close: () => void) => ReactNode); variant?: Parameters<typeof btn>[0]; size?: Parameters<typeof btn>[1]; triggerClass?: string; label?: string; wide?: boolean }) {
  const [el, setEl] = useState<HTMLDialogElement | null>(null), [open, setOpen] = useState(false), id = useId();
  const close = () => el?.close();
  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={label} className={triggerClass ?? btn(variant, size)} onClick={() => { setOpen(true); el?.showModal(); }}>{trigger}</button>
      <dialog ref={setEl} aria-labelledby={id} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === el) close(); }} className={clsx("m-auto max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto rounded-stage bg-paper p-0 text-left text-ink", wide ? "max-w-2xl" : "max-w-lg")}>
        <div className="p-5 sm:p-7"><div className="mb-5 flex items-start justify-between gap-4"><h2 id={id} className="title text-xl">{title}</h2><button type="button" onClick={close} className="-m-2 rounded-control p-2 text-muted hover:text-ink">Close</button></div>
          {open && (typeof children === "function" ? children(close) : children)}</div>
      </dialog>
    </>
  );
}
/** Remembers the browser time zone so "today" matches the member's calendar. */
export function TimeZone({ current }: { current: string }) {
  const router = useRouter();
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== current) { document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`; router.refresh(); }
  }, [current, router]);
  return null;
}
