import { RegisterForm } from "@/components/auth-forms";
import { GOOGLE_AUTH } from "@/lib/env";
export const metadata = { title: "Create account" };
export default function Page() { return <RegisterForm google={GOOGLE_AUTH} />; }
