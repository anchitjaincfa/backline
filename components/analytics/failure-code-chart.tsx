"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { prettifyFailureCode } from "@/lib/briefing/render";

export interface FailureCodeCount {
  code: string;
  count: number;
}

export function FailureCodeChart({ data }: { data: FailureCodeCount[] }) {
  const top = data.slice(0, 8).map((d) => ({ label: prettifyFailureCode(d.code), count: d.count }));

  if (top.length === 0) {
    return <p className="py-10 text-center text-sm text-[var(--muted)]">No scored failures yet.</p>;
  }

  const height = Math.max(180, top.length * 34);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={top} layout="vertical" margin={{ top: 4, right: 36, left: 8, bottom: 4 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
        <YAxis type="category" dataKey="label" width={170} tick={{ fill: "var(--fg)", fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "var(--muted)" }}
          itemStyle={{ color: "var(--fg)" }}
          cursor={{ fill: "var(--border)", opacity: 0.3 }}
          formatter={(value: number) => [`${value} call${value === 1 ? "" : "s"}`, "Occurrences"]}
        />
        <Bar dataKey="count" fill="var(--color-signal-500)" radius={[0, 4, 4, 0]} maxBarSize={20}>
          <LabelList dataKey="count" position="right" style={{ fill: "var(--fg)", fontSize: 12, fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
