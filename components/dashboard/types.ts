import type { Call, CallAssessment, RecoveryCase } from "@/lib/types";

/**
 * View-model row types for the dashboard inbox list. These are shaped by
 * app/demo/queries.ts from the frozen lib/types.ts row types — they intentionally carry only
 * the fields the inbox table renders.
 */
export interface InboxRow {
  id: string;
  direction: Call["direction"];
  from_e164: string | null;
  to_e164: string | null;
  started_at: string | null;
  transcript_text: string | null;
  transcript_segments: Call["transcript_segments"];
  contact_display_name: string | null;
  assessment: Pick<CallAssessment, "call_outcome" | "failure_assessment" | "failure_confidence"> | null;
  recovery_case: Pick<RecoveryCase, "id" | "recovery_state" | "priority" | "due_at" | "recommended_channel"> | null;
}