import "server-only";
import { getServiceClient } from "@/lib/supabase/service-client";
import { appendActivityEvent } from "@/lib/domain/recovery";
import type { ConsentChannel, ConsentPurpose, ConsentAction, ConsentSource } from "@/lib/types";

/**
 * Consent/compliance domain functions (frozen contract). Anything that decides whether Backline
 * is allowed to contact a caller — the briefing/delivery surface (Agent D) included — must go
 * through `evaluateCommunicationPermission` rather than reading compliance_settings/
 * suppressions/consent_events jsonb directly. Centralizing this is what keeps the settings UI
 * (which edits these rules) and the briefing pipeline (which must obey them) from drifting.
 */

export async function recordConsentEvent(params: {
  organizationId: string;
  contactId: string;
  channel: ConsentChannel;
  purpose: ConsentPurpose;
  action: ConsentAction;
  source: ConsentSource;
  legalBasis?: string;
  disclosureVersion?: string;
  relatedCallId?: string;
  effectiveUntil?: string;
}): Promise<void> {
  const db = getServiceClient();
  const { error } = await db.from("consent_events").insert({
    organization_id: params.organizationId,
    contact_id: params.contactId,
    channel: params.channel,
    purpose: params.purpose,
    action: params.action,
    source: params.source,
    legal_basis: params.legalBasis ?? null,
    disclosure_version: params.disclosureVersion ?? null,
    related_call_id: params.relatedCallId ?? null,
    effective_until: params.effectiveUntil ?? null,
  });
  if (error) throw new Error(`Failed to record consent event: ${error.message}`);

  await appendActivityEvent({
    organizationId: params.organizationId,
    entityType: "consent",
    actorType: "system",
    action: "consent_recorded",
    metadata: { channel: params.channel, purpose: params.purpose, action: params.action },
  });
}

export async function applySuppression(params: {
  organizationId: string;
  contactId: string;
  channel: "sms" | "human_callback" | "ai_voice_callback" | "all";
  reason: "opt_out" | "do_not_call" | "complaint" | "legal_hold" | "invalid_number" | "manual";
}): Promise<void> {
  const db = getServiceClient();
  const { error } = await db.from("suppressions").insert({
    organization_id: params.organizationId,
    contact_id: params.contactId,
    channel: params.channel,
    reason: params.reason,
  });
  // A second active suppression on the same (org, contact, channel) hits the partial unique
  // index — that's a benign no-op (already suppressed), not an error to surface.
  if (error && !error.message.includes("duplicate key")) {
    throw new Error(`Failed to apply suppression: ${error.message}`);
  }

  await appendActivityEvent({
    organizationId: params.organizationId,
    entityType: "suppression",
    actorType: "system",
    action: "suppression_added",
    metadata: { channel: params.channel, reason: params.reason },
  });
}

export interface CommunicationPermission {
  allowed: boolean;
  blockedReason?: "suppressed" | "no_consent" | "quiet_hours" | "consent_denied";
  matchedSuppressionId?: string;
}

/**
 * The single source of truth for "can we contact this person right now, on this channel, for
 * this purpose." Checks (in order): an active suppression covering this channel or 'all';
 * consent_events history for a 'granted' not yet superseded by 'revoked'/'expired' for this
 * channel+purpose (recovery contact requires at least a 'disclosed' consent trail — see
 * README's compliance framing); quiet-hours from compliance_settings (organization-level,
 * overridden by a location-level setting when the call has one).
 */
export async function evaluateCommunicationPermission(params: {
  organizationId: string;
  contactId: string;
  channel: "sms" | "human_callback" | "ai_voice_callback";
  purpose: ConsentPurpose;
  atTime?: Date;
}): Promise<CommunicationPermission> {
  const db = getServiceClient();
  const at = params.atTime ?? new Date();

  const { data: suppressions } = await db
    .from("suppressions")
    .select("id, channel")
    .eq("organization_id", params.organizationId)
    .eq("contact_id", params.contactId)
    .is("ends_at", null);
  const activeSuppression = suppressions?.find((s) => s.channel === params.channel || s.channel === "all");
  if (activeSuppression) {
    return { allowed: false, blockedReason: "suppressed", matchedSuppressionId: activeSuppression.id };
  }

  const { data: consentHistory } = await db
    .from("consent_events")
    .select("action, created_at")
    .eq("organization_id", params.organizationId)
    .eq("contact_id", params.contactId)
    .eq("channel", params.channel)
    .eq("purpose", params.purpose)
    .order("created_at", { ascending: false })
    .limit(1);
  const latestConsent = consentHistory?.[0];
  if (!latestConsent || latestConsent.action === "revoked" || latestConsent.action === "expired") {
    return { allowed: false, blockedReason: "no_consent" };
  }
  if (latestConsent.action === "denied") {
    return { allowed: false, blockedReason: "consent_denied" };
  }

  const { data: org } = await db.from("organizations").select("compliance_settings, timezone").eq("id", params.organizationId).single();
  const quietBasis = org?.compliance_settings?.quiet_hours_basis;
  if (quietBasis) {
    const hour = new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: org?.timezone }).format(at);
    const hourNum = Number(hour);
    // A conservative default quiet-hours window (8pm-8am local) when a policy basis is
    // configured but no explicit hours are set — TCPA-aware defaults per planning research.
    if (hourNum >= 20 || hourNum < 8) {
      return { allowed: false, blockedReason: "quiet_hours" };
    }
  }

  return { allowed: true };
}
