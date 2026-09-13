import { Badge } from "@/components/ui/badge";
import type { CallOutcome, FailureAssessment, RecoveryState } from "@/lib/types";

const OUTCOME_LABELS: Record<CallOutcome, string> = {
  answered: "Answered",
  abandoned: "Abandoned",
  transferred: "Transferred",
  booked: "Booked",
  info_supplied: "Info supplied",
  voicemail: "Voicemail",
  spam: "Spam",
  unknown: "Unknown",
};

export function CallOutcomeBadge({ outcome }: { outcome: CallOutcome }) {
  const tone = outcome === "booked" ? "recovered" : outcome === "abandoned" ? "lost" : "neutral";
  return <Badge tone={tone}>{OUTCOME_LABELS[outcome]}</Badge>;
}

const FAILURE_LABELS: Record<FailureAssessment, string> = {
  none: "No issue",
  suspected: "Suspected failure",
  confirmed: "Confirmed failure",
  unknown: "Unknown",
};

/** Tone mapping is the domain contract: none/unknown = neutral, suspected = signal, confirmed = lost. */
export function FailureAssessmentBadge({ assessment }: { assessment: FailureAssessment }) {
  const tone = assessment === "confirmed" ? "lost" : assessment === "suspected" ? "signal" : "neutral";
  return <Badge tone={tone}>{FAILURE_LABELS[assessment]}</Badge>;
}

const RECOVERY_LABELS: Record<RecoveryState, string> = {
  unassigned: "Unassigned",
  assigned: "Assigned",
  attempted: "Attempted",
  reached: "Reached",
  recovered: "Recovered",
  unrecoverable: "Unrecoverable",
};

export function RecoveryStateBadge({ state }: { state: RecoveryState }) {
  const tone =
    state === "recovered" ? "recovered" : state === "unrecoverable" ? "lost" : state === "unassigned" ? "signal" : "neutral";
  return <Badge tone={tone}>{RECOVERY_LABELS[state]}</Badge>;
}