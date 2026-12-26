"use client";
import { useState } from "react";
import { TrendChart } from "./charts";
export function StrengthChart({ lifts, unit }: { lifts: { name: string; data: { date: string; value: number }[] }[]; unit: string }) {
  const [i, setI] = useState(0), l = lifts[i], gain = Math.round((l.data.at(-1)!.value - l.data[0].value) * 10) / 10;
  return <><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><label className="text-sm text-paper/75">Exercise<select value={i} onChange={(e) => setI(+e.target.value)} className="mt-1 block min-h-11 rounded-control border border-white/25 bg-charcoal px-3 text-base font-semibold text-paper">{lifts.map((x, k) => <option key={x.name} value={k}>{x.name}</option>)}</select></label><p className="num text-paper/85">{gain >= 0 ? "+" : "\u2212"}{Math.abs(gain)} {unit} since the first session</p></div><TrendChart key={i} label={`Estimated one-rep max, ${l.name}`} unit={unit} data={l.data} /></>;
}
