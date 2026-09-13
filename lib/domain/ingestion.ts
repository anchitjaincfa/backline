import "server-only";
import { getServiceClient } from "@/lib/supabase/service-client";
import { hashPayload } from "@/lib/crypto/secrets";
import { scoreCall } from "@/lib/scoring";
import type { NormalizedCallEvent, Call, WebhookAuthStatus } from "@/lib/types";
import { appendAssessmentRevision, openRecoveryCase } from "@/lib/domain/recovery";

/**
 * Shared ingestion boundary (frozen contract — see Codex round-3/4 seam analysis). This is the
 * ONLY code path allowed to write to `calls` from a provider event. Webhook route handlers
 * (owned by the settings/webhooks surface) do signature verification and payload parsing, then
 * call `acceptProviderEvent` with an already-normalized event. Never write to `calls` /
 * `webhook_events` / `call_assessments` / `recovery_cases` directly from a route handler or a
 * UI server action — go through this module and lib/domain/recovery.ts instead.
 */
export interface AcceptProviderEventParams {
  organizationId: string;
  providerConnectionId: string;
  event: NormalizedCallEvent;
  rawPayload: Record<string, unknown>;
  authenticationStatus: WebhookAuthStatus;
}

export interface AcceptProviderEventResult {
  callId: string;
  webhookEventId: string;
  duplicate: boolean;
}

export async function acceptProviderEvent(params: AcceptProviderEventParams): Promise<AcceptProviderEventResult> {
  const { organizationId, providerConnectionId, event, rawPayload, authenticationStatus } = params;
  const db = getServiceClient();
  const payloadHash = hashPayload(JSON.stringify(rawPayload));

  // Idempotency: (provider_connection_id, provider_event_key) is unique. A duplicate delivery
  // (Retell retries up to 3x on non-2xx within its 10s timeout) must be a no-op, not a re-merge.
  const { data: existingEvent } = await db
    .from("webhook_events")
    .select("id, call_id, processing_status")
    .eq("provider_connection_id", providerConnectionId)
    .eq("provider_event_key", event.providerEventKey)
    .maybeSingle();

  if (existingEvent?.processing_status === "processed" && existingEvent.call_id) {
    return { callId: existingEvent.call_id, webhookEventId: existingEvent.id, duplicate: true };
  }

  const { data: webhookEvent, error: webhookInsertError } = await db
    .from("webhook_events")
    .upsert(
      {
        organization_id: organizationId,
        provider_connection_id: providerConnectionId,
        provider_call_id: event.providerCallId || null,
        event_type: event.eventType,
        provider_event_key: event.providerEventKey,
        payload_hash: Buffer.from(payloadHash).toString("hex"),
        provider_occurred_at: event.providerOccurredAt ?? null,
        authentication_status: authenticationStatus,
        raw_payload: rawPayload,
        processing_status: "accepted",
      },
      { onConflict: "provider_connection_id,provider_event_key" }
    )
    .select("id")
    .single();
  if (webhookInsertError || !webhookEvent) {
    throw new Error(`Failed to record webhook_event: ${webhookInsertError?.message}`);
  }

  const { callId } = await mergeNormalizedCall({ organizationId, providerConnectionId, event });

  await db
    .from("webhook_events")
    .update({ call_id: callId, processing_status: "processed" })
    .eq("id", webhookEvent.id);

  // Only score on events that plausibly carry the full picture (end-of-call / call_analyzed /
  // call_ended) — an early status-update / call_started has too little signal.
  if (["end-of-call-report", "call_analyzed", "call_ended"].includes(event.eventType)) {
    const { data: call } = await db.from("calls").select("*").eq("id", callId).single();
    const { data: org } = await db.from("organizations").select("*").eq("id", organizationId).single();
    if (call && org) {
      const result = scoreCall({ call: call as Call, organization: org });
      await appendAssessmentRevision({ organizationId, callId, result, sourceEventId: webhookEvent.id });
      if (result.failure_assessment === "suspected" || result.failure_assessment === "confirmed") {
        await openRecoveryCase({ organizationId, callId, priority: result.priority, recommendedChannel: result.recommended_channel, confidence: result.failure_confidence });
      }
    }
  }

  return { callId, webhookEventId: webhookEvent.id, duplicate: false };
}

/**
 * Upserts the `calls` row for (providerConnectionId, event.providerCallId). Field-level merge
 * authority: a field present (not undefined) on `event` always overwrites; a field the event
 * doesn't carry is left untouched on an existing row. This is what lets Retell's call_ended
 * (no call_analysis) and call_analyzed (has it) both update the same row correctly without
 * one clobbering the other's fields with nulls.
 */
export async function mergeNormalizedCall(params: {
  organizationId: string;
  providerConnectionId: string;
  event: NormalizedCallEvent;
}): Promise<{ callId: string }> {
  const { organizationId, providerConnectionId, event } = params;
  const db = getServiceClient();

  const { data: existing } = await db
    .from("calls")
    .select("id")
    .eq("provider_connection_id", providerConnectionId)
    .eq("provider_call_id", event.providerCallId)
    .maybeSingle();

  let contactId: string | null = null;
  if (event.fromE164) {
    const { data: contact } = await db
      .from("contacts")
      .upsert({ organization_id: organizationId, phone_e164: event.fromE164 }, { onConflict: "organization_id,phone_e164" })
      .select("id")
      .single();
    contactId = contact?.id ?? null;
  }

  let phoneNumberId: string | null = null;
  let locationId: string | null = null;
  if (event.externalNumberId) {
    const { data: phoneNumber } = await db
      .from("phone_numbers")
      .select("id, location_id")
      .eq("provider_connection_id", providerConnectionId)
      .eq("external_number_id", event.externalNumberId)
      .maybeSingle();
    phoneNumberId = phoneNumber?.id ?? null;
    locationId = phoneNumber?.location_id ?? null;
  }

  let voiceAgentId: string | null = null;
  if (event.externalAgentId) {
    const { data: voiceAgent } = await db
      .from("voice_agents")
      .select("id")
      .eq("provider_connection_id", providerConnectionId)
      .eq("external_agent_id", event.externalAgentId)
      .maybeSingle();
    voiceAgentId = voiceAgent?.id ?? null;
  }

  const patch: Record<string, unknown> = {};
  const setIfDefined = (key: string, value: unknown) => {
    if (value !== undefined) patch[key] = value;
  };
  setIfDefined("direction", event.direction);
  setIfDefined("from_e164", event.fromE164);
  setIfDefined("to_e164", event.toE164);
  setIfDefined("provider_status", event.providerStatus);
  setIfDefined("provider_end_reason", event.providerEndReason);
  setIfDefined("started_at", event.startedAt);
  setIfDefined("ended_at", event.endedAt);
  setIfDefined("duration_ms", event.durationMs);
  setIfDefined("transcript_text", event.transcriptText);
  setIfDefined("transcript_segments", event.transcriptSegments);
  if (contactId) patch.contact_id = contactId;
  if (phoneNumberId) patch.phone_number_id = phoneNumberId;
  if (locationId) patch.location_id = locationId;
  if (voiceAgentId) patch.voice_agent_id = voiceAgentId;
  patch.provider_metadata = event.providerMetadata;
  patch.normalizer_version = "v1";
  patch.routing_resolution_source = phoneNumberId ? "provider_number" : voiceAgentId ? "provider_agent" : "manual";

  if (event.recordingConsent) {
    setIfDefined("recording_consent_status", event.recordingConsent.status);
    setIfDefined("recording_consent_method", event.recordingConsent.method);
    setIfDefined("recording_consent_disclosed_at", event.recordingConsent.disclosedAt);
    setIfDefined("recording_consent_granted_at", event.recordingConsent.grantedAt);
    patch.recording_consent_source = event.provider === "vapi" ? "vapi_metadata" : "retell_metadata";
  }

  if (existing) {
    const { error } = await db.from("calls").update(patch).eq("id", existing.id);
    if (error) throw new Error(`Failed to merge call ${existing.id}: ${error.message}`);
    return { callId: existing.id };
  }

  const { data: created, error: insertError } = await db
    .from("calls")
    .insert({
      organization_id: organizationId,
      provider_connection_id: providerConnectionId,
      provider_call_id: event.providerCallId,
      source: "live",
      ...patch,
    })
    .select("id")
    .single();
  if (insertError || !created) throw new Error(`Failed to create call: ${insertError?.message}`);
  return { callId: created.id };
}
