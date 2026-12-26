import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isConfigured, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

const PUBLIC = ["/", "/login", "/register", "/forgot-password", "/setup", "/privacy"];
const GUEST_ONLY = ["/login", "/register", "/forgot-password"];

/** Refreshes the auth session and keeps signed-out visitors out of member pages. Data access is enforced again by RLS. */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const open = PUBLIC.includes(pathname) || pathname.startsWith("/auth/");
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!isConfigured) return pathname === "/" || pathname === "/setup" || pathname === "/privacy" ? NextResponse.next() : go("/setup");

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all) => {
        all.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  const redirect = (path: string) => {
    const r = go(path);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };
  if (!data?.claims && !open) return redirect(`/login?next=${encodeURIComponent(pathname + search)}`);
  if (data?.claims && GUEST_ONLY.includes(pathname)) return redirect("/home");
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|media/|icon|apple-icon|manifest|robots|.*\\.(?:webp|png|svg|ico|mp4|webm)$).*)"] };
