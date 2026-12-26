import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
/** Clears a session whose account no longer exists. */
export async function GET() {
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/login");
}
