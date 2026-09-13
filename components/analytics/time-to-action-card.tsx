import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export function TimeToActionCard({
  avgMinutesToFirstAttempt,
  avgMinutesToReached,
  avgMinutesToRecovered,
}: {
  avgMinutesToFirstAttempt: number | null;
  avgMinutesToReached: number | null;
  avgMinutesToRecovered: number | null;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Speed to recovery</CardTitle>
      </CardHeader>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="To first attempt" value={avgMinutesToFirstAttempt} />
        <Stat label="To reached" value={avgMinutesToReached} />
        <Stat label="To recovered" value={avgMinutesToRecovered} />
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-lg border border-[var(--border)] p-3">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className="mt-1 text-xl font-semibold text-[var(--fg)]">{value == null ? "—" : formatMinutes(value)}</div>
    </div>
  );
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = Math.round(minutes % 60);
  return remainder === 0 ? `${hours}h` : `${hours}h ${remainder}m`;
}
