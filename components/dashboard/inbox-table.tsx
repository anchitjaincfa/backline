"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { CallOutcomeBadge, FailureAssessmentBadge, RecoveryStateBadge } from "@/components/dashboard/status-badges";
import { maskCaller, transcriptSnippet, formatRelativeTime, CHANNEL_LABELS } from "@/components/dashboard/format";
import type { InboxRow } from "@/components/dashboard/types";
import type { FailureAssessment, RecoveryState } from "@/lib/types";

type RecoveryFilterValue = RecoveryState | "all" | "none";
type FailureFilterValue = FailureAssessment | "all";

const RECOVERY_FILTERS: Array<{ value: RecoveryFilterValue; label: string }> = [
  { value: "all", label: "All cases" },
  { value: "none", label: "No case" },
  { value: "unassigned", label: "Unassigned" },
  { value: "assigned", label: "Assigned" },
  { value: "attempted", label: "Attempted" },
  { value: "reached", label: "Reached" },
  { value: "recovered", label: "Recovered" },
  { value: "unrecoverable", label: "Unrecoverable" },
];

const FAILURE_FILTERS: Array<{ value: FailureFilterValue; label: string }> = [
  { value: "all", label: "All calls" },
  { value: "none", label: "No issue" },
  { value: "suspected", label: "Suspected" },
  { value: "confirmed", label: "Confirmed" },
  { value: "unknown", label: "Unknown" },
];

/** Client-side filterable call queue — the seeded dataset is small (~40 calls/org), so no
 * server round-trip is needed for filtering. */
export function InboxTable({ rows }: { rows: InboxRow[] }) {
  const [recoveryFilter, setRecoveryFilter] = useState<RecoveryFilterValue>("all");
  const [failureFilter, setFailureFilter] = useState<FailureFilterValue>("all");

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (recoveryFilter === "none" && row.recovery_case) return false;
      if (recoveryFilter !== "all" && recoveryFilter !== "none" && row.recovery_case?.recovery_state !== recoveryFilter) {
        return false;
      }
      if (failureFilter !== "all" && (row.assessment?.failure_assessment ?? "unknown") !== failureFilter) return false;
      return true;
    });
  }, [rows, recoveryFilter, failureFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <FilterSelect label="Recovery" value={recoveryFilter} onChange={setRecoveryFilter} options={RECOVERY_FILTERS} />
        <FilterSelect label="Failure" value={failureFilter} onChange={setFailureFilter} options={FAILURE_FILTERS} />
        <p className="ml-auto text-xs text-[var(--muted)]">
          {filtered.length} of {rows.length} calls
        </p>
      </div>

      {filtered.length === 0 ? (
        <Card className="text-center text-sm text-[var(--muted)]">No calls match these filters.</Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((row) => (
            <Link key={row.id} href={`/demo/calls/${row.id}`} className="block">
              <Card className="grid gap-3 transition-colors hover:border-ink-300 sm:grid-cols-[1.3fr_1fr_0.9fr_0.9fr_2fr] sm:items-center dark:hover:border-ink-600">
                <div>
                  <p className="text-sm font-medium">{maskCaller(row.direction, row.from_e164, row.to_e164, row.contact_display_name)}</p>
                  <p className="text-xs text-[var(--muted)]">{formatRelativeTime(row.started_at)}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <CallOutcomeBadge outcome={row.assessment?.call_outcome ?? "unknown"} />
                  <FailureAssessmentBadge assessment={row.assessment?.failure_assessment ?? "unknown"} />
                </div>
                <div>
                  {row.recovery_case ? (
                    <RecoveryStateBadge state={row.recovery_case.recovery_state} />
                  ) : (
                    <span className="text-xs text-[var(--muted)]">No case</span>
                  )}
                </div>
                <p className="text-xs text-[var(--muted)]">
                  {row.recovery_case ? CHANNEL_LABELS[row.recovery_case.recommended_channel] : "—"}
                </p>
                <p className="truncate text-xs text-[var(--muted)] sm:whitespace-normal">
                  {transcriptSnippet(row.transcript_text, row.transcript_segments)}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 text-sm text-[var(--fg)]"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}