"use server";
import { revalidatePath } from "next/cache";
import { dbFail, done, type ActionState } from "@/lib/action";
import { requireViewer } from "@/lib/session";
export async function clearCoach(): Promise<ActionState> {
  const v = await requireViewer(), { error } = await v.supabase.from("coach_messages").delete().eq("user_id", v.id);
  if (error) return dbFail(error);
  revalidatePath("/coach"); return done("Conversation deleted");
}
