import { redirect } from "next/navigation";
import { LinkButton, Logo } from "@/components/ui";
import { isConfigured } from "@/lib/env";
export const metadata = { title: "Connect Supabase", robots: { index: false } };
const steps = [
  ["Create a Supabase project", "Or run npm run db:start for a local one."],
  ["Apply the database", "npx supabase link, then npx supabase db push --include-seed"],
  ["Add the keys", "Copy .env.example to .env.local and fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."],
  ["Restart the app", "Environment variables are read at start-up."],
];
export default function Page() {
  if (isConfigured) redirect("/login");
  return (
    <main className="mx-auto max-w-xl p-6 py-16"><Logo /><h1 className="display mt-10 text-4xl">Connect a database to continue</h1>
      <p className="mt-3 text-muted">Accounts and tracking need Supabase, and this copy of NEXFIT has no Supabase keys yet. Nothing can be saved until they are added.</p>
      <ol className="mt-8 grid gap-5">{steps.map(([t, d], i) => <li key={t} className="flex gap-4"><span className="num grid size-8 shrink-0 place-items-center rounded-full bg-pistachio font-bold">{i + 1}</span><div><p className="font-semibold">{t}</p><p className="text-muted">{d}</p></div></li>)}</ol>
      <LinkButton href="/" variant="outline" className="mt-10">Back to the start page</LinkButton></main>
  );
}
