"use client";
import { ErrorView } from "@/components/error-view";
export default function E(p: { error: unknown; retry: () => void }) { return <main className="mx-auto max-w-xl p-6"><ErrorView {...p} /></main>; }
