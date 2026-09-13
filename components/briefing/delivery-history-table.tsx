import { Badge } from "@/components/ui/badge";
import type { DeliveryHistoryRow } from "@/lib/briefing/deliver";

const STATUS_TONE: Record<string, "neutral" | "signal" | "recovered" | "lost"> = {
  previewed: "neutral",
  queued: "signal",
  sent: "recovered",
  delivered: "recovered",
  bounced: "lost",
  complained: "lost",
  failed: "lost",
  skipped_not_configured: "signal",
};

const MODE_LABEL: Record<string, string> = {
  preview: "Preview",
  provider_test: "Test send",
  real: "Real send",
};

export function DeliveryHistoryTable({ rows }: { rows: DeliveryHistoryRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-[var(--muted)]">No deliveries yet for this organization.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--muted)]">
            <th className="py-2 pr-4 font-medium">Briefing</th>
            <th className="py-2 pr-4 font-medium">Mode</th>
            <th className="py-2 pr-4 font-medium">Destination</th>
            <th className="py-2 pr-4 font-medium">Status</th>
            <th className="py-2 font-medium">Provider message</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-[var(--border)] last:border-0">
              <td className="py-2 pr-4 text-[var(--fg)]">{row.briefingDate || "—"}</td>
              <td className="py-2 pr-4 text-[var(--muted)]">{MODE_LABEL[row.mode] ?? row.mode}</td>
              <td className="py-2 pr-4 text-[var(--muted)]">{row.destinationEmail ?? "—"}</td>
              <td className="py-2 pr-4">
                <Badge tone={STATUS_TONE[row.status] ?? "neutral"}>{row.status.replace(/_/g, " ")}</Badge>
              </td>
              <td className="py-2 text-[var(--muted)]">{row.providerMessageId ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
