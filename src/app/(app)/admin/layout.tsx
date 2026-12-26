import { Tabs } from "@/components/nav";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/session";
export const metadata = { title: "Admin" };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <><PageHeader title="Admin" /><Tabs label="Admin" items={[["/admin", "Overview"], ["/admin/members", "Members"], ["/admin/exercises", "Exercises"], ["/admin/programs", "Programs"], ["/admin/community", "Moderation"], ["/admin/challenges", "Challenges"], ["/admin/images", "Images and categories"]]} />{children}</>;
}
