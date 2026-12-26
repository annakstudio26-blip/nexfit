import { LoginForm } from "@/components/auth-forms";
import { GOOGLE_AUTH } from "@/lib/env";
export const metadata = { title: "Log in" };
export default async function Page({ searchParams }: PageProps<"/login">) {
  const q = await searchParams;
  return <LoginForm google={GOOGLE_AUTH} next={typeof q.next === "string" ? q.next : undefined} linkError={q.error === "link"} />;
}
