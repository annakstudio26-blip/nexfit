import { logout } from "@/actions/auth";
import { btn, Logo } from "@/components/ui";
export const metadata = { title: "Account suspended" };
export default function Page() {
  return <main className="mx-auto grid min-h-dvh max-w-md content-center gap-5 p-6"><Logo /><h1 className="display text-3xl">Your account is suspended</h1><p className="text-muted">A NEXFIT administrator has suspended this account, so training and community features are unavailable. Reply to your registration e-mail if you think this is a mistake.</p><form action={logout}><button className={btn("dark")}>Log out</button></form></main>;
}
