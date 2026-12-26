import { TimeZone } from "@/components/form";
import { BottomNav, Sidebar, TopBar } from "@/components/nav";
import { requireViewer } from "@/lib/session";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const v = await requireViewer(), admin = v.account.role === "admin";
  return (
    <div className="lg:flex"><a href="#content" className="sr-only z-50 rounded-control bg-pistachio px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <TimeZone current={v.tz} /><Sidebar admin={admin} /><TopBar admin={admin} />
      <main id="content" className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pt-6 pb-28 sm:px-8 lg:pt-10 lg:pb-16">{children}</main><BottomNav /></div>
  );
}
