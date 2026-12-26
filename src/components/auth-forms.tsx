"use client";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { login, loginWithGoogle, register, requestReset, setPassword } from "@/actions/auth";
import { ActionButton, ActionForm, FormError, Input, Submit } from "./form";
import { textLink } from "./ui";

const Google = ({ next }: { next?: string }) => (
  <><ActionButton action={() => loginWithGoogle(next)} size="md" className="w-full">
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden><path fill="#4285F4" d="M23 12.300c0-.8-.1-1.600-.2-2.300H12v4.500h6.200a5.300 5.300 0 0 1-2.300 3.500v2.900h3.700c2.200-2 3.400-5 3.400-8.600Z" /><path fill="#34A853" d="M12 23.500c3.100 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.700H1.800v3A11.500 11.500 0 0 0 12 23.500Z" /><path fill="#FBBC05" d="M5.600 14.200a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400l3.800-3Z" /><path fill="#EA4335" d="M12 5.100c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5.100 12 5.100Z" /></svg>
    Continue with Google</ActionButton><p className="my-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with e-mail</p></>
);
const Sent = ({ title, children }: { title: string; children: React.ReactNode }) => <div role="status"><MailCheck className="size-8 text-moss" aria-hidden /><h1 className="display mt-4 text-3xl">{title}</h1><p className="mt-3 text-muted">{children}</p></div>;

export function RegisterForm({ google }: { google: boolean }) {
  const [sent, setSent] = useState("");
  if (sent) return <Sent title="Confirm your e-mail">We sent a link to <strong className="text-ink">{sent}</strong>. Open it on this device to finish creating your account.</Sent>;
  return (
    <><h1 className="display mb-6 text-4xl">Create your account</h1>{google && <Google next="/onboarding" />}
      <ActionForm action={register} noValidate className="grid gap-4" onDone={(s) => setSent(s.id ?? "")}>
        <Input label="Name" name="full_name" autoComplete="name" required /><Input label="E-mail" name="email" type="email" autoComplete="email" required /><Input label="Password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." required />
        <Submit size="lg">Create account</Submit></ActionForm>
      <p className="mt-6 text-muted">Already a member? <Link href="/login" className={textLink}>Log in</Link></p><p className="mt-2 text-sm text-muted">Your body data is private. <Link href="/privacy" className={textLink}>See who can view what</Link></p></>
  );
}
export function LoginForm({ google, next, linkError }: { google: boolean; next?: string; linkError?: boolean }) {
  return (
    <><h1 className="display mb-6 text-4xl">Log in</h1>{linkError && <FormError>That link has expired or was already used. Log in, or request a new one.</FormError>}{google && <Google next={next} />}
      <ActionForm action={login} noValidate className="grid gap-4"><input type="hidden" name="next" value={next ?? ""} /><Input label="E-mail" name="email" type="email" autoComplete="email" required /><Input label="Password" name="password" type="password" autoComplete="current-password" required /><Submit size="lg">Log in</Submit></ActionForm>
      <p className="mt-6"><Link href="/forgot-password" className={textLink}>Forgot your password?</Link></p><p className="mt-2 text-muted">New here? <Link href="/register" className={textLink}>Create an account</Link></p></>
  );
}
export function ForgotForm() {
  const [sent, setSent] = useState("");
  if (sent) return <Sent title="Check your inbox">If <strong className="text-ink">{sent}</strong> belongs to a NEXFIT account, a link to set a new password is on its way. Open it on this device.</Sent>;
  return <><h1 className="display mb-3 text-4xl">Reset your password</h1><p className="mb-6 text-muted">Enter your e-mail and we will send you a link to set a new one.</p><ActionForm action={requestReset} noValidate className="grid gap-4" onDone={(s) => setSent(s.id ?? "")}><Input label="E-mail" name="email" type="email" autoComplete="email" required /><Submit size="lg">Send link</Submit></ActionForm><p className="mt-6"><Link href="/login" className={textLink}>Back to login</Link></p></>;
}
export function PasswordForm({ onSaved }: { onSaved?: "home" }) {
  const router = useRouter();
  return <ActionForm action={setPassword} noValidate className="grid gap-4" resetOnDone onDone={() => { if (onSaved) router.push("/home"); }}><Input label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." /><Input label="Repeat new password" name="confirm" type="password" autoComplete="new-password" /><Submit className="justify-self-start">Save password</Submit></ActionForm>;
}
