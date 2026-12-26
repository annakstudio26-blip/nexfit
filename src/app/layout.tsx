import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Toaster } from "@/components/form";
import { SITE_URL } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "NEXFIT: connect, train, transform", template: "%s | NEXFIT" },
  description: "Training programs with animated demonstrations, live workout tracking, nutrition, private progress photos and a community that trains with you.",
  openGraph: { siteName: "NEXFIT", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0B0B0B" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="min-h-dvh">{children}<Toaster /></body></html>;
}
