"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";

export type FunnelStageKey = "unassigned" | "assigned" | "attempted" | "reached" | "recovered" | "unrecoverable";

export interface FunnelStage {
  stage: FunnelStageKey;
  label: string;
  count: number;
}

const STAGE_COLOR: Record<FunnelStageKey, string> = {
  unassigned: "var(--color-ink-300)",
  assigned: "var(--color-ink-500)",
  attempted: "var(--color-signal-500)",
  reached: "var(--color-signal-600)",
  recovered: "var(--color-recovered-500)",
  unrecoverable: "var(--color-lost-500)",
};

export function RecoveryFunnelChart({ data }: { data: FunnelStage[] }) {
  const total = data.reduce((sum, s) => sum + s.count, 0);
  if (total === 0) {
    return <p className="py-10 text-center text-sm text-[var(--muted)]">No recovery cases yet.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, left: 8, bottom: 4 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
        <YAxis type="category" dataKey="label" width={100} tick={{ fill: "var(--fg)", fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "var(--muted)" }}
          itemStyle={{ color: "var(--fg)" }}
          cursor={{ fill: "var(--border)", opacity: 0.3 }}
          formatter={(value: number) => [`${value} case${value === 1 ? "" : "s"}`, "Count"]}
        />
        <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={22}>
          {data.map((entry) => (
            <Cell key={entry.stage} fill={STAGE_COLOR[entry.stage]} />
          ))}
          <LabelList dataKey="count" position="right" style={{ fill: "var(--fg)", fontSize: 12, fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
