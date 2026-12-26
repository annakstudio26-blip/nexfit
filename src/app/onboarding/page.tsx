import { redirect } from "next/navigation";
import { TimeZone } from "@/components/form";
import { Onboarding } from "@/components/onboarding";
import { Logo } from "@/components/ui";
import { requireAccount } from "@/lib/session";
export const metadata = { title: "Set up your plan" };
export default async function Page() {
  const v = await requireAccount();
  if (v.profile.onboarded_at && v.goals) redirect("/home");
  return <main className="mx-auto max-w-xl px-5 py-8"><TimeZone current={v.tz} /><Logo className="mb-10" /><Onboarding userId={v.id} name={v.profile.full_name} username={v.profile.username} today={v.today} /></main>;
}
