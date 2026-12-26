import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { COACH_DAILY_LIMIT, COACH_MODEL, coachConfigured, coachSystem, memberFacts } from "@/lib/coach";
import { requireViewer } from "@/lib/session";

export const maxDuration = 120;
const Body = z.object({ message: z.string().trim().min(1).max(2000) });
const problem = (error: string, status: number) => Response.json({ error }, { status });
const DECLINED = "I can't help with that one. Ask me about your training, technique, recovery or everyday nutrition. For health concerns, please talk to a doctor or another qualified professional.";

/** Streams newline-delimited JSON: {"t": text} pieces, then {"done": true} or {"error": message}; {"replace": text} swaps the whole answer. */
export async function POST(req: Request) {
  // same-origin only: this endpoint spends money on behalf of the signed-in member
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))) return problem("Not allowed.", 403);
  const v = await requireViewer();
  if (!coachConfigured) return problem("The coach is not switched on for this site yet.", 503);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return problem("Write a message of up to 2,000 characters.", 400);
  const quota = await v.supabase.rpc("consume_coach_message", { p_limit: COACH_DAILY_LIMIT });
  if (quota.error) { console.error("[coach]", quota.error.message); return problem("The coach is not available right now. Try again in a moment.", 500); }
  if (!quota.data) return problem(`You have used today's ${COACH_DAILY_LIMIT} coach messages. Come back tomorrow.`, 429);

  const history = await v.supabase.from("coach_messages").select("role, content").order("created_at", { ascending: false }).limit(20);
  const saved = await v.supabase.from("coach_messages").insert({ user_id: v.id, role: "user", content: body.data.message });
  if (history.error || saved.error) { console.error("[coach]", (history.error ?? saved.error)!.message); return problem("Your message could not be saved. Try again in a moment.", 500); }
  const past = history.data.reverse(); while (past[0]?.role === "assistant") past.shift();
  const [system, facts] = await Promise.all([coachSystem(v), memberFacts(v)]);

  const client = new Anthropic();
  const run = client.beta.messages.stream({
    model: COACH_MODEL, max_tokens: 8000, output_config: { effort: "medium" },
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }, { type: "text", text: facts }],
    messages: [...past.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })), { role: "user", content: body.data.message }],
  }, { signal: req.signal });

  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(out) {
      const send = (o: object) => { try { out.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch { /* the member closed the page */ } };
      try {
        run.on("text", (t) => send({ t }));
        const msg = await run.finalMessage();
        let text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
        if (msg.stop_reason === "refusal" || !text) { text = DECLINED; send({ replace: text }); }
        else if (msg.stop_reason === "max_tokens") { text += "\n\n(This answer was cut short. Ask me to continue.)"; send({ replace: text }); }
        const r = await v.supabase.from("coach_messages").insert({ user_id: v.id, role: "assistant", content: text.slice(0, 20000) });
        if (r.error) console.error("[coach] answer not saved", r.error.message);
        send(r.error ? { error: "This answer could not be saved to your history." } : { done: true });
      } catch (e) {
        if (!req.signal.aborted) {
          console.error("[coach]", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
          send({ error: e instanceof Anthropic.RateLimitError || (e instanceof Anthropic.APIError && e.status === 529) ? "The coach is busy. Wait a minute and send it again." : "The coach could not answer. Try again in a moment." });
        }
      }
      try { out.close(); } catch { /* already closed */ }
    },
    cancel() { run.abort(); },
  }), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
