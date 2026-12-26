import { PasswordForm } from "@/components/auth-forms";
import { DeleteAccount, GoalSettings, PersonalSettings, PrivacySettings } from "@/components/settings";
import { PageHeader } from "@/components/ui";
import { age, CM_PER_IN, fromKg, nutritionTargets, round } from "@/lib/calc";
import { currentWeight } from "@/lib/queries";
import { requireViewer } from "@/lib/session";
export const metadata = { title: "Settings" };
export default async function Page() {
  const v = await requireViewer(), g = v.goals, cm = v.account.height_cm!, kg = (await currentWeight(v)).weight_kg, inches = cm / CM_PER_IN;
  const t = nutritionTargets({ kg, cm, age: age(v.account.date_of_birth!, v.today), gender: v.account.gender, activity: g.activity_level, goal: g.goal });
  const block = "grid gap-x-12 gap-y-5 border-t border-ink py-8 lg:grid-cols-[1fr_2fr]", h = (t: string, d: string) => <div><h2 className="title text-xl">{t}</h2><p className="mt-1 text-muted">{d}</p></div>;
  return (
    <><PageHeader title="Settings" />
      <section id="personal" className={block}>{h("Personal information", "Your name, username, photo and bio are visible to members who can open your profile. The rest is private.")}<div><PersonalSettings userId={v.id} avatar={v.profile.avatar_path} bio={v.profile.bio} units={v.units} today={v.today} d={{ full_name: v.profile.full_name, username: v.profile.username, date_of_birth: v.account.date_of_birth, gender: v.account.gender }} metric={{ height: cm }} imperial={{ height: Math.floor(inches / 12), height_in: round(inches % 12) }} /></div></section>
      <section id="goals" className={block}>{h("Goals and preferences", "Changing your goal or target weight restarts goal progress from your current weight.")}<GoalSettings units={v.units} kcal={g.kcal_target_override} estimate={t.kcal} d={{ ...g, weight: fromKg(kg, v.units), target_weight: fromKg(g.target_weight_kg, v.units) }} /></section>
      <section id="privacy" className={block}>{h("Privacy", "The database checks these rules on every request.")}<PrivacySettings visibility={v.profile.visibility} stats={v.profile.stats_visibility} /></section>
      <section className={block}>{h("Password", `You log in with ${v.account.email}.`)}<div className="max-w-md"><PasswordForm /></div></section>
      <section className={block}>{h("Delete account", "Removes your account, history, photos, posts and coach conversations for good.")}<DeleteAccount username={v.profile.username} /></section></>
  );
}
