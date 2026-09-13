import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export function RevenueAtRiskCard({
  openCases,
  estimatedValueAtRisk,
  avgTicket,
  confirmedTotal,
  confirmedCount,
}: {
  openCases: number;
  estimatedValueAtRisk: number;
  avgTicket: number | null;
  confirmedTotal: number;
  confirmedCount: number;
}) {
  const maxBar = Math.max(estimatedValueAtRisk, confirmedTotal, 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenue at risk vs. recovered</CardTitle>
      </CardHeader>
      <div className="space-y-3">
        <BarRow label="Estimated at risk" value={estimatedValueAtRisk} max={maxBar} color="var(--color-signal-500)" />
        <BarRow label="Confirmed recovered" value={confirmedTotal} max={maxBar} color="var(--color-recovered-500)" />
      </div>
      <p className="mt-3 text-xs text-[var(--muted)]">
        {avgTicket != null
          ? `Estimated at $${avgTicket.toLocaleString("en-US")} avg ticket × ${openCases} open case${openCases === 1 ? "" : "s"}. This is a projection, not confirmed revenue.`
          : "No open cases right now."}{" "}
        Confirmed recovered value reflects {confirmedCount} outcome{confirmedCount === 1 ? "" : "s"} marked human-confirmed
        or provider-extracted — not modeled estimates.
      </p>
    </Card>
  );
}

function BarRow({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-[var(--muted)]">{label}</span>
        <span className="font-semibold text-[var(--fg)]">${Math.round(value).toLocaleString("en-US")}</span>
      </div>
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--color-ink-100)]">
        <div className="h-full rounded-full" style={{ width: `${Math.max(pct, value > 0 ? 3 : 0)}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
