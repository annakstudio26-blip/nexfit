"use client";
import { useEffect } from "react";
import { btn, LinkButton } from "./ui";
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="grid max-w-lg gap-4 py-10" role="alert"><h1 className="display text-3xl">This page could not load</h1><p className="text-muted">Nothing you saved is lost. Check your connection and try again. If it keeps happening, the service may be down for a moment.</p><div className="flex gap-2"><button className={btn("dark")} onClick={() => retry()}>Try again</button><LinkButton href="/home" variant="outline">Go to Home</LinkButton></div></div>;
}
