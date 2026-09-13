"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export interface CallVolumePoint {
  date: string;
  calls: number;
}

export function CallVolumeChart({ data }: { data: CallVolumePoint[] }) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-[var(--muted)]">No calls in the last 14 days.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fill: "var(--muted)", fontSize: 11 }}
          tickLine={false}
          axisLine={{ stroke: "var(--border)" }}
          tickFormatter={formatShortDate}
          minTickGap={24}
        />
        <YAxis allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 11 }} tickLine={false} axisLine={false} width={32} />
        <Tooltip
          contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "var(--muted)" }}
          itemStyle={{ color: "var(--fg)" }}
          labelFormatter={(value) => formatShortDate(String(value))}
          formatter={(value: number) => [`${value} call${value === 1 ? "" : "s"}`, "Calls"]}
        />
        <Line
          type="monotone"
          dataKey="calls"
          name="Calls"
          stroke="var(--color-signal-500)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-signal-500)", strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function formatShortDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
}
