import { PasswordForm } from "@/components/auth-forms";
export const metadata = { title: "Choose a new password" };
export default function Page() { return <><h1 className="display mb-6 text-4xl">Choose a new password</h1><PasswordForm onSaved="home" /></>; }
