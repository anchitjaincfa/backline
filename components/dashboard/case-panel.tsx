"use client";

import { useState, useTransition } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RecoveryStateBadge } from "@/components/dashboard/status-badges";
import { formatDueStatus } from "@/components/dashboard/format";
import { transitionCaseAction, assignCaseAction } from "@/app/demo/actions";
import type { RecoveryCase, RecoveryState, Member } from "@/lib/types";

const PRIORITY_LABELS: Record<number, string> = { 1: "P1 — urgent", 2: "P2", 3: "P3", 4: "P4", 5: "P5 — low" };

type TransitionButton = { to: RecoveryState; label: string; variant?: "primary" | "destructive" | "secondary" };

/** State-transition buttons appropriate to the case's CURRENT state only, per the state
 * machine enforced by lib/domain/recovery.ts's transitionRecoveryCase. */
const TRANSITIONS: Record<RecoveryState, TransitionButton[]> = {
  unassigned: [{ to: "unrecoverable", label: "Mark unrecoverable", variant: "destructive" }],
  assigned: [
    { to: "attempted", label: "Log attempt" },
    { to: "unrecoverable", label: "Mark unrecoverable", variant: "destructive" },
  ],
  attempted: [
    { to: "reached", label: "Reached" },
    { to: "unrecoverable", label: "Mark unrecoverable", variant: "destructive" },
  ],
  reached: [
    { to: "recovered", label: "Recovered" },
    { to: "unrecoverable", label: "Mark unrecoverable", variant: "destructive" },
  ],
  recovered: [],
  unrecoverable: [{ to: "unassigned", label: "Reopen", variant: "secondary" }],
};

export function CasePanel({
  recoveryCase,
  members,
  callId,
  actorName,
}: {
  recoveryCase: RecoveryCase;
  members: Member[];
  callId: string;
  actorName: string | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const due = formatDueStatus(recoveryCase.due_at);
  const actions = TRANSITIONS[recoveryCase.recovery_state] ?? [];

  function handleTransition(to: RecoveryState) {
    setError(null);
    startTransition(async () => {
      const result = await transitionCaseAction(recoveryCase.id, to, callId);
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });
  }

  function handleAssign(assigneeId: string) {
    setError(null);
    startTransition(async () => {
      const result = await assignCaseAction(recoveryCase.id, assigneeId || null, callId);
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recovery case</CardTitle>
        <RecoveryStateBadge state={recoveryCase.recovery_state} />
      </CardHeader>

      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-[var(--muted)]">Priority</span>
          <span>{PRIORITY_LABELS[recoveryCase.priority] ?? recoveryCase.priority}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[var(--muted)]">Due</span>
          <span className={due?.overdue ? "font-medium text-lost-500" : ""}>{due?.label ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="shrink-0 text-[var(--muted)]">Assignee</span>
          <select
            defaultValue={recoveryCase.assignee_id ?? ""}
            onChange={(e) => handleAssign(e.target.value)}
            disabled={isPending}
            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 text-sm text-[var(--fg)]"
          >
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.role})
              </option>
            ))}
          </select>
        </div>
      </div>

      {actions.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
          {actions.map((action) => (
            <Button
              key={action.to}
              variant={action.variant ?? "primary"}
              size="sm"
              disabled={isPending}
              onClick={() => handleTransition(action.to)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}

      {recoveryCase.recovery_state === "recovered" && (
        <p className="mt-4 text-xs text-recovered-500">This case is recovered — no further action needed.</p>
      )}

      {error && <p className="mt-3 text-sm text-lost-500">{error}</p>}

      <p className="mt-4 text-xs italic text-[var(--muted)]" title="There is no real login in this demo yet.">
        Actions here are recorded as {actorName ?? "the org's owner"} — this demo has no real login.
      </p>
    </Card>
  );
}