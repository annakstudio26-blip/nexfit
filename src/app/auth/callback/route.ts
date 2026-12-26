import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

/** Finishes e-mail confirmation, password recovery and Google login. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams, next = safeNext(q.get("next"));
  const supabase = await createClient();
  const code = q.get("code"), token_hash = q.get("token_hash"), type = q.get("type") as EmailOtpType | null;
  const { error } = code ? await supabase.auth.exchangeCodeForSession(code)
    : token_hash && type ? await supabase.auth.verifyOtp({ token_hash, type }) : { error: new Error("missing code") };
  redirect(error ? "/login?error=link" : next);
}
