import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export function OverturnRateCard({ total, overturned, rate }: { total: number; overturned: number; rate: number }) {
  const pct = Math.round(rate * 100);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Model trust: assessment overturn rate</CardTitle>
      </CardHeader>
      <div className="text-3xl font-semibold text-[var(--fg)]">{total === 0 ? "—" : `${pct}%`}</div>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {total === 0 ? "No assessments recorded yet." : `${overturned} of ${total} AI call assessments were corrected by a human.`}
      </p>
      {total > 0 && (
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--color-ink-100)]">
          <div className="h-full rounded-full bg-[var(--color-signal-500)]" style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
      )}
      <p className="mt-2 text-xs text-[var(--muted)]">
        Lower is better — it means the rules/model engine is getting the call right without a human needing to step in.
      </p>
    </Card>
  );
}
