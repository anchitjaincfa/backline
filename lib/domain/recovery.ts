import "server-only";
import { getServiceClient } from "@/lib/supabase/service-client";
import type { ScoringResult, RecoveryState, RecommendedChannel } from "@/lib/types";

/**
 * Shared recovery-domain mutation boundary (frozen contract). Nobody outside this module
 * writes to call_assessments / recovery_cases / activity_events directly — not the dashboard
 * UI, not the webhook ingestion path (lib/domain/ingestion.ts calls into these functions, it
 * doesn't touch the tables itself either). This is what keeps two different surfaces (the
 * inbox UI transitioning a case, and a new provider event rescoring a call) from independently
 * inventing incompatible state-transition or audit behavior.
 *
 * Invariants enforced here:
 *  - a provider-driven rescoring never overwrites a human correction (assessor_kind='human'
 *    rows are only ever superseded by another explicit human correction)
 *  - exactly one call_assessments row per call has is_current = true
 *  - every recovery_cases mutation is paired with an activity_events row in the same call
 */

const VALID_TRANSITIONS: Record<RecoveryState, RecoveryState[]> = {
  unassigned: ["assigned", "unrecoverable"],
  assigned: ["attempted", "unassigned", "unrecoverable"],
  attempted: ["reached", "attempted", "unrecoverable"],
  reached: ["recovered", "unrecoverable", "attempted"],
  recovered: [],
  unrecoverable: ["unassigned"], // reopen
};

export async function appendAssessmentRevision(params: {
  organizationId: string;
  callId: string;
  result: ScoringResult;
  sourceEventId?: string;
  correctedBy?: string; // member id — presence means this is a human correction
}): Promise<{ assessmentId: string }> {
  const db = getServiceClient();

  const { data: current } = await db
    .from("call_assessments")
    .select("id, revision, assessor_kind")
    .eq("call_id", params.callId)
    .eq("is_current", true)
    .maybeSingle();

  // A human correction always wins. A rule/model rescore must not clobber an existing human
  // assessment — record it as a non-current historical revision instead of promoting it.
  const wouldClobberHuman = current?.assessor_kind === "human" && !params.correctedBy;

  const nextRevision = (current?.revision ?? 0) + 1;

  if (current && !wouldClobberHuman) {
    await db.from("call_assessments").update({ is_current: false }).eq("id", current.id);
  }

  const { data: inserted, error } = await db
    .from("call_assessments")
    .insert({
      organization_id: params.organizationId,
      call_id: params.callId,
      revision: wouldClobberHuman ? nextRevision : nextRevision,
      is_current: !wouldClobberHuman,
      call_outcome: params.result.call_outcome,
      failure_assessment: params.result.failure_assessment,
      failure_confidence: params.result.failure_confidence,
      failure_codes: params.result.failure_codes,
      primary_failure_code: params.result.primary_failure_code,
      evidence: params.result.evidence,
      assessor_kind: params.correctedBy ? "human" : params.result.assessor_kind,
      engine_version: params.result.engine_version,
      corrected_by: params.correctedBy ?? null,
      corrected_at: params.correctedBy ? new Date().toISOString() : null,
    })
    .select("id")
    .single();
  if (error || !inserted) throw new Error(`Failed to append assessment revision: ${error?.message}`);

  await appendActivityEvent({
    organizationId: params.organizationId,
    entityType: "call_assessment",
    entityId: inserted.id,
    actorType: params.correctedBy ? "member" : "system",
    actorId: params.correctedBy,
    action: "rescored",
    note: sourceEventNote(params.sourceEventId, wouldClobberHuman),
  });

  return { assessmentId: inserted.id };
}

function sourceEventNote(sourceEventId: string | undefined, wouldClobberHuman: boolean): string {
  const parts: string[] = [];
  if (sourceEventId) parts.push(`source_webhook_event=${sourceEventId}`);
  if (wouldClobberHuman) parts.push("non-current: would have overwritten a human correction");
  return parts.join("; ");
}

export async function openRecoveryCase(params: {
  organizationId: string;
  callId: string;
  priority: 1 | 2 | 3 | 4 | 5;
  recommendedChannel: RecommendedChannel;
  confidence: number;
}): Promise<{ caseId: string; created: boolean }> {
  const db = getServiceClient();

  const { data: existing } = await db.from("recovery_cases").select("id").eq("call_id", params.callId).maybeSingle();
  if (existing) return { caseId: existing.id, created: false };

  const { data: slaPolicy } = await db
    .from("sla_policies")
    .select("id, target_minutes")
    .eq("organization_id", params.organizationId)
    .eq("is_active", true)
    .order("priority", { ascending: true })
    .limit(1)
    .maybeSingle();

  const dueAt = new Date(Date.now() + (slaPolicy?.target_minutes ?? 60) * 60_000).toISOString();

  const { data: created, error } = await db
    .from("recovery_cases")
    .insert({
      organization_id: params.organizationId,
      call_id: params.callId,
      recovery_state: "unassigned",
      priority: params.priority,
      recommended_channel: params.recommendedChannel,
      sla_policy_id: slaPolicy?.id ?? null,
      due_at: dueAt,
    })
    .select("id")
    .single();
  if (error || !created) throw new Error(`Failed to open recovery case: ${error?.message}`);

  await appendActivityEvent({
    organizationId: params.organizationId,
    recoveryCaseId: created.id,
    entityType: "recovery_case",
    entityId: created.id,
    actorType: "system",
    action: "created",
    toState: "unassigned",
  });

  return { caseId: created.id, created: true };
}

export async function transitionRecoveryCase(params: {
  organizationId: string;
  caseId: string;
  toState: RecoveryState;
  actorMemberId: string;
  note?: string;
}): Promise<void> {
  const db = getServiceClient();
  const { data: current, error: fetchError } = await db
    .from("recovery_cases")
    .select("recovery_state, version")
    .eq("id", params.caseId)
    .eq("organization_id", params.organizationId)
    .single();
  if (fetchError || !current) throw new Error(`Recovery case not found: ${fetchError?.message}`);

  const allowed = VALID_TRANSITIONS[current.recovery_state as RecoveryState] ?? [];
  if (!allowed.includes(params.toState)) {
    throw new Error(`Invalid transition ${current.recovery_state} -> ${params.toState}`);
  }

  const timestampFieldMap: Partial<Record<RecoveryState, string>> = {
    attempted: "first_attempt_at",
    reached: "reached_at",
    recovered: "recovered_at",
    unrecoverable: "closed_at",
  };
  const timestampField = timestampFieldMap[params.toState];

  const patch: Record<string, unknown> = { recovery_state: params.toState, version: current.version + 1 };
  if (timestampField) patch[timestampField] = new Date().toISOString();

  // Optimistic concurrency: only apply if version hasn't moved since we read it.
  const { error: updateError, count } = await db
    .from("recovery_cases")
    .update(patch, { count: "exact" })
    .eq("id", params.caseId)
    .eq("version", current.version);
  if (updateError) throw new Error(`Failed to transition case: ${updateError.message}`);
  if (!count) throw new Error("Concurrent modification detected — reload and retry.");

  await appendActivityEvent({
    organizationId: params.organizationId,
    recoveryCaseId: params.caseId,
    entityType: "recovery_case",
    entityId: params.caseId,
    actorType: "member",
    actorId: params.actorMemberId,
    action: "status_changed",
    fromState: current.recovery_state,
    toState: params.toState,
    note: params.note,
  });
}

export async function assignRecoveryCase(params: {
  organizationId: string;
  caseId: string;
  assigneeId: string | null;
  actorMemberId: string;
}): Promise<void> {
  const db = getServiceClient();
  const { data: current, error: fetchError } = await db
    .from("recovery_cases")
    .select("assignee_id, recovery_state, version")
    .eq("id", params.caseId)
    .eq("organization_id", params.organizationId)
    .single();
  if (fetchError || !current) throw new Error(`Recovery case not found: ${fetchError?.message}`);

  const nextState = params.assigneeId && current.recovery_state === "unassigned" ? "assigned" : current.recovery_state;

  const { error: updateError, count } = await db
    .from("recovery_cases")
    .update({ assignee_id: params.assigneeId, recovery_state: nextState, version: current.version + 1 }, { count: "exact" })
    .eq("id", params.caseId)
    .eq("version", current.version);
  if (updateError) throw new Error(`Failed to assign case: ${updateError.message}`);
  if (!count) throw new Error("Concurrent modification detected — reload and retry.");

  await appendActivityEvent({
    organizationId: params.organizationId,
    recoveryCaseId: params.caseId,
    entityType: "recovery_case",
    entityId: params.caseId,
    actorType: "member",
    actorId: params.actorMemberId,
    action: params.assigneeId ? "assigned" : "unassigned",
    fromState: current.recovery_state,
    toState: nextState,
  });
}

export async function appendActivityEvent(params: {
  organizationId: string;
  recoveryCaseId?: string;
  entityType: "recovery_case" | "provider_connection" | "consent" | "suppression" | "sla_policy" | "compliance_settings" | "call_assessment";
  entityId?: string;
  actorType: "member" | "demo_session" | "system" | "provider";
  actorId?: string;
  action: string;
  fromState?: string;
  toState?: string;
  note?: string;
  metadata?: Record<string, unknown>;
  idempotencyKey?: string;
}): Promise<void> {
  const db = getServiceClient();
  const { error } = await db.from("activity_events").insert({
    organization_id: params.organizationId,
    recovery_case_id: params.recoveryCaseId ?? null,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    actor_type: params.actorType,
    actor_id: params.actorId ?? null,
    action: params.action,
    from_state: params.fromState ?? null,
    to_state: params.toState ?? null,
    note: params.note ?? null,
    metadata: params.metadata ?? {},
    idempotency_key: params.idempotencyKey ?? null,
  });
  if (error && !error.message.includes("duplicate key")) {
    throw new Error(`Failed to append activity event: ${error.message}`);
  }
}
