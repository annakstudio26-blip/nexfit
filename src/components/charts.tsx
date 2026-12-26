"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { shortDate } from "@/lib/labels";

const AXIS = { tick: { fill: "#a9aea5", fontSize: 12 }, axisLine: false, tickLine: false } as const;
/** Round axis steps (1, 2, 5 × 10ⁿ) covering the data. */
function ticks(lo: number, hi: number) {
  const raw = Math.max((hi - lo) / 4, 1), mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw)!;
  const from = Math.floor(lo / step) * step, n = Math.max(1, Math.ceil((hi - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + i * step);
}
type Row = { date: string; value: number };
type Props = { data: Row[]; unit: string; label: string; height?: number; name?: string };
function Tip({ active, payload, label, unit }: { active?: boolean; payload?: readonly { value?: unknown }[]; label?: unknown; unit: string }) {
  if (!active || !payload?.length) return null;
  return <div className="rounded-control border border-white/15 bg-ink px-3 py-2 text-sm text-paper"><p className="opacity-70">{shortDate(String(label))}</p><p className="num font-bold">{Number(payload[0].value).toLocaleString("en")} {unit}</p></div>;
}
/** Same numbers as text, for screen readers and anyone who prefers a table. */
function Data({ data, unit, label, name = "Date" }: Props) {
  return (
    <details className="mt-3 text-sm"><summary className="w-fit text-paper/70 hover:text-paper">Show as table</summary>
      <div className="mt-2 max-h-56 overflow-auto"><table className="w-full"><caption className="sr-only">{label}</caption><thead className="text-left text-paper/70"><tr><th scope="col" className="py-1 font-medium">{name}</th><th scope="col" className="py-1 text-right font-medium">{unit}</th></tr></thead>
        <tbody className="num">{[...data].reverse().map((r) => <tr key={r.date} className="border-t border-white/10"><td className="py-1">{shortDate(r.date)}</td><td className="py-1 text-right">{r.value.toLocaleString("en")}</td></tr>)}</tbody></table></div></details>
  );
}
export function TrendChart({ goal, ...p }: Props & { goal?: number }) {
  const values = [...p.data.map((d) => d.value), ...(goal !== undefined ? [goal] : [])], y = ticks(Math.min(...values), Math.max(...values));
  const time = p.data.map((d) => ({ ...d, t: Date.parse(d.date) }));
  return (
    <figure aria-label={p.label}>
      <ResponsiveContainer width="100%" height={p.height ?? 240} initialDimension={{ width: 600, height: p.height ?? 240 }}>
        <LineChart data={time} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgb(255 255 255 / .09)" />
          <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(t) => shortDate(new Date(t).toISOString().slice(0, 10))} {...AXIS} minTickGap={36} />
          <YAxis ticks={y} interval={0} domain={[y[0], y.at(-1)!]} {...AXIS} width={48} allowDecimals={false} />
          {goal !== undefined && <ReferenceLine y={goal} stroke="#F7F8F4" strokeDasharray="4 5" strokeOpacity={0.6} label={{ value: `Target ${goal}`, fill: "#F7F8F4", fontSize: 12, position: "insideTopRight" }} />}
          <Tooltip content={({ active, payload, label }) => <Tip active={active} payload={payload} label={label ? new Date(Number(label)).toISOString().slice(0, 10) : ""} unit={p.unit} />} cursor={{ stroke: "#92978F", strokeDasharray: "3 4" }} />
          <Line dataKey="value" type="monotone" stroke="#B7D99A" strokeWidth={2.5} dot={p.data.length < 16 ? { r: 4, fill: "#B7D99A", stroke: "#171917", strokeWidth: 2 } : false} activeDot={{ r: 6, stroke: "#171917", strokeWidth: 2 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
      <Data {...p} />
    </figure>
  );
}
export function WeekBars({ goal, ...p }: Props & { goal?: number }) {
  const y = ticks(0, Math.max(1, goal ?? 0, ...p.data.map((d) => d.value)));
  return (
    <figure aria-label={p.label}>
      <ResponsiveContainer width="100%" height={p.height ?? 220} initialDimension={{ width: 600, height: p.height ?? 220 }}>
        <BarChart data={p.data} margin={{ top: 10, right: goal === undefined ? 4 : 40, left: -14, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgb(255 255 255 / .09)" />
          <XAxis dataKey="date" tickFormatter={shortDate} {...AXIS} minTickGap={18} />
          <YAxis {...AXIS} width={48} allowDecimals={false} ticks={y} interval={0} domain={[0, y.at(-1)!]} />
          {goal !== undefined && <ReferenceLine y={goal} stroke="#F7F8F4" strokeDasharray="4 5" strokeOpacity={0.6} label={{ value: "Goal", fill: "#F7F8F4", fontSize: 12, position: "right" }} />}
          <Tooltip content={({ active, payload, label }) => <Tip active={active} payload={payload} label={label} unit={p.unit} />} cursor={{ fill: "rgb(255 255 255 / .06)" }} />
          <Bar dataKey="value" fill="#B7D99A" radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
      <Data {...p} name="Week of" />
    </figure>
  );
}
