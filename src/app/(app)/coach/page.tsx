import { CoachChat } from "@/components/coach";
import { PageHeader } from "@/components/ui";
import { coachConfigured } from "@/lib/coach";
import { GOALS } from "@/lib/labels";
import { must, requireViewer } from "@/lib/session";
export const metadata = { title: "Coach" };
export default async function Page() {
  const v = await requireViewer(), g = v.goals, history = must(await v.supabase.from("coach_messages").select("role, content").order("created_at", { ascending: false }).limit(60)).reverse();
  const starters = [`Which program suits my goal to ${GOALS[g.goal].toLowerCase()}?`, "How do I improve my squat technique?", `I only have ${Math.min(30, g.session_minutes)} minutes today. What should I do?`, "How much rest do I need between hard sessions?", "Give me an easier version of the push-up", "Ideas for a high-protein breakfast that fits my diet"];
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-13rem)] max-w-3xl flex-col lg:min-h-[calc(100dvh-7rem)]">
      <PageHeader title="Coach" intro="Knows your goal, level, equipment and recent workouts. When you send a message, these facts and your first name go to Anthropic’s Claude to write the answer." />
      {!coachConfigured && <div className="rounded-stage bg-pistachio-soft p-5"><p className="font-semibold">The coach is not switched on yet</p><p className="mt-1">{v.account.role === "admin" ? <>Add <code>ANTHROPIC_API_KEY</code> and <code>COACH_MODEL</code> to the server environment and restart the app. The README has the steps.</> : "The site owner still has to connect it. Your workouts, programs and technique guides work as usual."}</p></div>}
      <CoachChat initial={history} starters={starters} enabled={coachConfigured} />
    </div>
  );
}
