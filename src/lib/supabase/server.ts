import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Acts as the signed-in member: every query goes through Row Level Security. */
export async function createClient() {
  const jar = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        // Server Components cannot write cookies; src/proxy.ts refreshes the session instead.
        try { all.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
      },
    },
  });
}
