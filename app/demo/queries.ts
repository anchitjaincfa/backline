import "server-only";
import { getServiceClient } from "@/lib/supabase/service-client";
import type { Call, CallAssessment, RecoveryCase, CommercialOutcomeRow, ActivityEvent, Member } from "@/lib/types";
import type { InboxRow } from "@/components/dashboard/types";

/**
 * Dashboard-surface read queries. Everything here is scoped to a single organizationId and
 * reads directly from the service client (per the coordinator's instructions — the inbox/call
 * detail surfaces are exempt from the analytics repository pattern in lib/repositories).
 */

export async function getInboxCalls(organizationId: string): Promise<InboxRow[]> {
  const db = getServiceClient();
  const { data, error } = await db
    .from("calls")
    .select(
      `id, direction, from_e164, to_e164, started_at, transcript_text, transcript_segments,
       contact:contact_id(display_name),
       call_assessments(call_outcome, failure_assessment, failure_confidence, is_current),
       recovery_cases(id, recovery_state, priority, due_at, recommended_channel)`
    )
    .eq("organization_id", organizationId)
    .order("started_at", { ascending: false, nullsFirst: false });

  if (error) throw new Error(`Failed to load inbox calls: ${error.message}`);

  return (data ?? []).map((row: any) => ({
    id: row.id,
    direction: row.direction,
    from_e164: row.from_e164,
    to_e164: row.to_e164,
    started_at: row.started_at,
    transcript_text: row.transcript_text,
    transcript_segments: row.transcript_segments ?? [],
    contact_display_name: row.contact?.display_name ?? null,
    assessment: (row.call_assessments ?? []).find((a: any) => a.is_current) ?? null,
    recovery_case: Array.isArray(row.recovery_cases) ? row.recovery_cases[0] ?? null : row.recovery_cases ?? null,
  }));
}

export interface CallDetail {
  call: Call;
  assessment: CallAssessment | null;
  recoveryCase: RecoveryCase | null;
  commercialOutcome: CommercialOutcomeRow | null;
  activity: ActivityEvent[];
  members: Member[];
  contactDisplayName: string | null;
}

export async function getCallDetail(organizationId: string, callId: string): Promise<CallDetail | null> {
  const db = getServiceClient();

  const { data: call, error } = await db
    .from("calls")
    .select("*, contact:contact_id(display_name)")
    .eq("organization_id", organizationId)
    .eq("id", callId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load call: ${error.message}`);
  if (!call) return null;

  const { data: assessment } = await db
    .from("call_assessments")
    .select("*")
    .eq("call_id", callId)
    .eq("is_current", true)
    .maybeSingle();

  const { data: recoveryCase } = await db.from("recovery_cases").select("*").eq("call_id", callId).maybeSingle();

  const { data: commercialOutcome } = await db.from("commercial_outcomes").select("*").eq("call_id", callId).maybeSingle();

  let activity: ActivityEvent[] = [];
  if (recoveryCase) {
    const { data } = await db
      .from("activity_events")
      .select("*")
      .eq("recovery_case_id", recoveryCase.id)
      .order("created_at", { ascending: true });
    activity = data ?? [];
  }

  const { data: members } = await db.from("members").select("*").eq("organization_id", organizationId).order("name", { ascending: true });

  const { contact, ...callFields } = call as any;

  return {
    call: callFields as Call,
    assessment: (assessment as CallAssessment) ?? null,
    recoveryCase: (recoveryCase as RecoveryCase) ?? null,
    commercialOutcome: (commercialOutcome as CommercialOutcomeRow) ?? null,
    activity,
    members: (members as Member[]) ?? [],
    contactDisplayName: contact?.display_name ?? null,
  };
}

/**
 * There is no real login in this demo — every mutating action is attributed to the org's
 * first owner (falling back to its first manager). Used both to display "acting as ..." in
 * the UI and as the actorMemberId passed into lib/domain/recovery.ts.
 */
export async function getCurrentActor(organizationId: string): Promise<Member | null> {
  const db = getServiceClient();
  const { data: owner } = await db
    .from("members")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("role", "owner")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (owner) return owner as Member;

  const { data: manager } = await db
    .from("members")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("role", "manager")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (manager as Member) ?? null;
}