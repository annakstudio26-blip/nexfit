import type { z } from "zod";

export type ActionState = { ok?: boolean; error?: string; message?: string; fields?: Record<string, string>; id?: string };
export type FormAction = (state: ActionState, form: FormData) => Promise<ActionState>;
export const fail = (error: string, fields?: Record<string, string>): ActionState => ({ error, fields });
export const done = (message?: string): ActionState => ({ ok: true, message });

/** Turns database errors into something a member can act on; details go to the server log. */
export function dbFail(error: { message: string; code?: string }, fallback = "That could not be saved. Try again in a moment."): ActionState {
  if (error.code === "P0001") return fail(error.message.charAt(0).toUpperCase() + error.message.slice(1) + ".");
  console.error("[db]", error.code, error.message);
  if (error.code === "42501") return fail("You do not have access to do that.");
  return fail(fallback);
}
/** Empty strings count as "not filled in"; repeated names become arrays when listed in `lists`. */
export function parse<S extends z.ZodType>(schema: S, form: FormData, lists: string[] = []): { data: z.output<S>; error?: never } | { data?: never; error: ActionState } {
  const raw: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const v = form.get(key);
    if (v !== "") raw[key] = v;
  }
  for (const key of lists) raw[key] = form.getAll(key).filter((v) => v !== "");
  const r = schema.safeParse(raw);
  if (r.success) return { data: r.data };
  const fields: Record<string, string> = {};
  for (const i of r.error.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
  return { error: fail(Object.values(fields)[0], fields) };
}
