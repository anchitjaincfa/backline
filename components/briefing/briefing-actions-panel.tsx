"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  sendTestEmailAction,
  sendRealEmailAction,
  INITIAL_ACTION_STATE,
  type BriefingActionState,
} from "@/app/demo/briefing/actions";

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Sending…" : children}
    </Button>
  );
}

function StatusLine({ state }: { state: BriefingActionState }) {
  if (state.status === "idle") return null;
  return (
    <div className="mt-2 flex items-start gap-2 text-sm">
      <Badge tone={state.status === "success" ? "recovered" : "lost"}>{state.status === "success" ? "Sent" : "Not sent"}</Badge>
      <span className="text-[var(--fg)]">{state.message}</span>
    </div>
  );
}

export function BriefingActionsPanel() {
  const [testState, testAction] = useActionState(sendTestEmailAction, INITIAL_ACTION_STATE);
  const [realState, realAction] = useActionState(sendRealEmailAction, INITIAL_ACTION_STATE);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-[var(--fg)]">Send a test email</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Sends the real, rendered briefing through Resend to Resend&apos;s own test inbox (delivered@resend.dev) — a real
          API call, no live customer inbox involved.
        </p>
        <form action={testAction} className="mt-3">
          <SubmitButton>Send test email</SubmitButton>
        </form>
        <StatusLine state={testState} />
      </div>

      <div className="border-t border-[var(--border)] pt-6">
        <h3 className="text-sm font-semibold text-[var(--fg)]">Email me this briefing</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Sends the live briefing to a real inbox via Resend. Limited to 3 sends per organization per hour.
        </p>
        <form action={realAction} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="h-10 min-w-[220px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--fg)] outline-none focus:ring-2 focus:ring-[var(--color-signal-500)]"
          />
          <SubmitButton>Email me this briefing</SubmitButton>
        </form>
        <StatusLine state={realState} />
      </div>
    </div>
  );
}
