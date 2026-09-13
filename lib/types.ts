/**
 * FROZEN CONTRACT — lib/types.ts
 *
 * Every type here mirrors a CHECK constraint or column in the `backline` Postgres schema
 * (see supabase/migrations, or ask the coordinator for the DDL). This file is owned by the
 * coordinator (Phase A). Application agents (marketing, dashboard, analytics/briefing,
 * settings/webhooks) import from here but never edit it — if a type is missing something you
 * need, report it, don't add it unilaterally; a silent local fork of these types is exactly
 * the kind of seam bug that breaks integration.
 */

// ---------- enums (string literal unions matching DB CHECK constraints) ----------

export type OrganizationKind = "real" | "demo_template" | "demo_session";
export type Vertical = "hvac" | "dental" | "auto_repair" | "plumbing";

export type Provider = "vapi" | "retell" | "demo";
export type AuthScheme = "vapi_bearer" | "vapi_hmac" | "retell_hmac_api_key" | "fixture";

export type CallSource = "live" | "fixture" | "seed";
export type CallDirection = "inbound" | "outbound" | "unknown";

export type RecordingConsentStatus =
  | "not_requested"
  | "disclosed"
  | "granted"
  | "declined"
  | "unknown"
  | "provider_unavailable";
export type RecordingConsentMethod = "verbal" | "stay_on_line" | "written" | "provider_unknown";
export type RecordingConsentSource = "vapi_metadata" | "retell_metadata" | "manual" | "unknown";

export type RoutingResolutionSource = "provider_number" | "provider_agent" | "fixture" | "manual";

export type WebhookAuthStatus = "verified" | "fixture" | "rejected";
export type WebhookProcessingStatus = "accepted" | "processed" | "failed" | "ignored";

// The 4 orthogonal outcome dimensions (this is the core redesign from round-1 review —
// do NOT collapse these back into one enum).
export type CallOutcome =
  | "answered"
  | "abandoned"
  | "transferred"
  | "booked"
  | "info_supplied"
  | "voicemail"
  | "spam"
  | "unknown";
export type FailureAssessment = "none" | "suspected" | "confirmed" | "unknown";
export type AssessorKind = "rule" | "model" | "human";

export type RecoveryState = "unassigned" | "assigned" | "attempted" | "reached" | "recovered" | "unrecoverable";
export type RecommendedChannel = "manual_call" | "sms" | "email" | "none";

export type CommercialOutcome = "booked" | "quote_sent" | "revenue_won" | "revenue_lost" | "unknown";
export type ValueBasis = "configured_average" | "provider_extracted" | "model_estimate" | "human_confirmed";

export type FailureCategory =
  | "telephony"
  | "conversation_latency"
  | "conversation_quality"
  | "speech_language"
  | "knowledge_policy"
  | "workflow_tool"
  | "transfer_handoff"
  | "booking_commercial"
  | "business_configuration"
  | "compliance"
  | "caller_nonfailure"
  | "unknown";
export type FailureActionability =
  | "human_recovery"
  | "agent_configuration"
  | "external_system"
  | "business_operations"
  | "investigate"
  | "none";

export type ActivityEntityType =
  | "recovery_case"
  | "provider_connection"
  | "consent"
  | "suppression"
  | "sla_policy"
  | "compliance_settings"
  | "call_assessment";
export type ActivityActorType = "member" | "demo_session" | "system" | "provider";
export type ActivityAction =
  | "created"
  | "assigned"
  | "unassigned"
  | "status_changed"
  | "note"
  | "call_attempt"
  | "sms_attempt"
  | "email"
  | "quote_sent"
  | "appointment_booked"
  | "closed"
  | "reopened"
  | "consent_recorded"
  | "suppression_added"
  | "suppression_removed"
  | "settings_changed"
  | "connection_created"
  | "connection_rotated"
  | "rescored";

export type ConsentChannel = "sms" | "human_callback" | "ai_voice_callback";
export type ConsentPurpose = "recovery" | "transactional" | "marketing";
export type ConsentAction = "granted" | "denied" | "revoked" | "expired";
export type ConsentSource = "vapi_metadata" | "retell_metadata" | "manual" | "demo_seed";

export type SuppressionChannel = "sms" | "human_callback" | "ai_voice_callback" | "all";
export type SuppressionReason = "opt_out" | "do_not_call" | "complaint" | "legal_hold" | "invalid_number" | "manual";

export type BriefingStatus = "rendered" | "finalized";
export type DeliveryMode = "preview" | "provider_test" | "real";
export type DeliveryStatus =
  | "previewed"
  | "queued"
  | "sent"
  | "delivered"
  | "bounced"
  | "complained"
  | "failed"
  | "skipped_not_configured";

// ---------- row types (mirror table columns) ----------

export interface Organization {
  id: string;
  name: string;
  kind: OrganizationKind;
  vertical: Vertical;
  timezone: string;
  currency: string;
  compliance_settings: ComplianceSettings;
  template_organization_id: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Shape of organizations.compliance_settings / locations.compliance_settings (jsonb). */
export interface ComplianceSettings {
  quiet_hours_basis?: "organization_policy" | "jurisdiction" | "customer_preference";
  retention_days?: {
    transcripts?: number;
    recordings?: number;
    raw_events?: number;
  };
  recording_all_party_consent_required?: boolean;
  schema_version: 1;
}

export interface Location {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  timezone: string;
  compliance_settings: ComplianceSettings;
  created_at: string;
  updated_at: string;
}

export interface Member {
  id: string;
  organization_id: string;
  name: string;
  email: string | null;
  role: "owner" | "manager" | "agent" | "viewer";
  created_at: string;
}

export interface ProviderConnection {
  id: string;
  organization_id: string;
  provider: Provider;
  public_connection_id: string;
  auth_scheme: AuthScheme;
  // webhook_secret_* columns are never selected into application code except inside
  // lib/crypto/secrets.ts + the webhook route that verifies signatures. Do not add them here.
  external_workspace_id: string | null;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface VoiceAgent {
  id: string;
  organization_id: string;
  provider_connection_id: string;
  external_agent_id: string;
  name: string;
}

export interface PhoneNumber {
  id: string;
  organization_id: string;
  provider_connection_id: string;
  location_id: string | null;
  default_voice_agent_id: string | null;
  external_number_id: string;
  e164: string;
}

export interface Contact {
  id: string;
  organization_id: string;
  phone_e164: string;
  display_name: string | null;
  created_at: string;
}

export interface TranscriptSegment {
  role: "agent" | "caller" | "system";
  text: string;
  offset_ms: number;
  end_ms?: number;
  event?: "tool_call" | "tool_result" | "transfer_attempt" | "silence" | "interruption";
}

export interface Call {
  id: string;
  organization_id: string;
  provider_connection_id: string;
  provider_call_id: string;
  location_id: string | null;
  phone_number_id: string | null;
  voice_agent_id: string | null;
  agent_config_fingerprint: string | null;
  contact_id: string | null;
  source: CallSource;
  direction: CallDirection;
  from_e164: string | null;
  to_e164: string | null;
  provider_status: string | null;
  provider_end_reason: string | null;
  started_at: string | null;
  ended_at: string | null;
  duration_ms: number | null;
  transcript_text: string | null;
  transcript_segments: TranscriptSegment[];
  provider_metadata: Record<string, unknown>;
  recording_consent_status: RecordingConsentStatus;
  recording_consent_method: RecordingConsentMethod | null;
  recording_consent_source: RecordingConsentSource | null;
  recording_consent_disclosed_at: string | null;
  recording_consent_granted_at: string | null;
  recording_consent_source_event_id: string | null;
  recording_consent_detail: Record<string, unknown>;
  normalizer_version: string;
  routing_resolution_source: RoutingResolutionSource | null;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface WebhookEvent {
  id: string;
  organization_id: string;
  provider_connection_id: string;
  call_id: string | null;
  provider_call_id: string | null;
  event_type: string;
  provider_event_key: string;
  authentication_status: WebhookAuthStatus;
  processing_status: WebhookProcessingStatus;
  attempt_count: number;
  error_detail: string | null;
  received_at: string;
}

/** Per-code evidence entry inside call_assessments.evidence (jsonb array). */
export interface FailureEvidence {
  code: string;
  confidence: number;
  attributable_to: "voice_provider" | "agent_config" | "external_system" | "business_policy" | "caller" | "unknown";
  evidence_type: "provider_field" | "transcript_span" | "tool_event" | "timing_signal" | "rule" | "model";
  provider_field_path?: string;
  start_ms?: number;
  end_ms?: number;
  excerpt?: string;
  observed_value?: string;
}

export interface CallAssessment {
  id: string;
  organization_id: string;
  call_id: string;
  revision: number;
  is_current: boolean;
  call_outcome: CallOutcome;
  failure_assessment: FailureAssessment;
  failure_confidence: number;
  failure_codes: string[];
  primary_failure_code: string | null;
  evidence: FailureEvidence[];
  evidence_schema_version: string;
  assessor_kind: AssessorKind;
  engine_version: string;
  corrected_by: string | null;
  corrected_at: string | null;
  created_at: string;
}

export interface RecoveryCase {
  id: string;
  organization_id: string;
  call_id: string;
  recovery_state: RecoveryState;
  priority: 1 | 2 | 3 | 4 | 5;
  recommended_channel: RecommendedChannel;
  assignee_id: string | null;
  sla_policy_id: string | null;
  due_at: string | null;
  opened_at: string;
  first_attempt_at: string | null;
  reached_at: string | null;
  recovered_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface CommercialOutcomeRow {
  id: string;
  organization_id: string;
  call_id: string;
  commercial_outcome: CommercialOutcome;
  amount: number | null;
  currency: string;
  value_basis: ValueBasis;
  probability: number | null;
  confirmed_at: string | null;
  confirmed_by: string | null;
}

export interface ActivityEvent {
  id: string;
  organization_id: string;
  recovery_case_id: string | null;
  entity_type: ActivityEntityType;
  entity_id: string | null;
  actor_type: ActivityActorType;
  actor_id: string | null;
  action: ActivityAction;
  from_state: string | null;
  to_state: string | null;
  note: string | null;
  metadata: Record<string, unknown>;
  idempotency_key: string | null;
  created_at: string;
}

export interface ConsentEvent {
  id: string;
  organization_id: string;
  contact_id: string;
  channel: ConsentChannel;
  purpose: ConsentPurpose;
  action: ConsentAction;
  legal_basis: string | null;
  disclosure_version: string | null;
  source: ConsentSource;
  evidence: Record<string, unknown>;
  related_call_id: string | null;
  effective_until: string | null;
  created_at: string;
}

export interface Suppression {
  id: string;
  organization_id: string;
  contact_id: string;
  channel: SuppressionChannel;
  reason: SuppressionReason;
  starts_at: string;
  ends_at: string | null;
}

export interface SlaPolicy {
  id: string;
  organization_id: string;
  location_id: string | null;
  name: string;
  priority: number;
  match_conditions: SlaMatchConditions;
  target_minutes: number;
  business_hours_only: boolean;
  is_active: boolean;
}

/** Frozen JSON schema for sla_policies.match_conditions. */
export interface SlaMatchConditions {
  failure_codes?: string[];
  min_confidence?: number;
  direction?: CallDirection;
  recommended_channel?: RecommendedChannel;
  schema_version: 1;
}

export interface BusinessHours {
  id: string;
  location_id: string;
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday, matches JS Date#getDay()
  opens_at: string; // "HH:MM:SS"
  closes_at: string;
}

export interface BriefingRun {
  id: string;
  organization_id: string;
  briefing_date: string; // YYYY-MM-DD
  timezone: string;
  subject: string;
  html_snapshot: string;
  status: BriefingStatus;
  cutoff_at: string;
  case_ids: string[];
  renderer_version: string;
  created_at: string;
}

export interface MessageDelivery {
  id: string;
  organization_id: string;
  briefing_run_id: string;
  destination_email: string | null;
  mode: DeliveryMode;
  provider: "resend" | "none";
  provider_message_id: string | null;
  status: DeliveryStatus;
  idempotency_key: string;
}

export interface FailureCode {
  code: string;
  category: FailureCategory;
  actionability: FailureActionability;
  label: string;
}

// ---------- normalization contract (lib/normalize/*) ----------

/**
 * Provider-agnostic shape both the Vapi and Retell adapters normalize into. Field-level merge
 * authority (which event is allowed to set which field) lives in lib/domain/ingestion.ts's
 * `mergeNormalizedCall`, NOT in the adapters — an adapter's job is only shape translation.
 * Fields the adapter couldn't determine from this particular event must be `undefined`
 * (omitted), never a guessed default — `mergeNormalizedCall` treats "missing" as "don't
 * overwrite what's already there."
 */
export interface NormalizedCallEvent {
  provider: Provider;
  providerConnectionId: string;
  providerCallId: string;
  eventType: string;
  providerEventKey: string;
  providerOccurredAt?: string;
  direction?: CallDirection;
  fromE164?: string;
  toE164?: string;
  externalAgentId?: string;
  externalNumberId?: string;
  providerStatus?: string;
  providerEndReason?: string;
  startedAt?: string;
  endedAt?: string;
  durationMs?: number;
  transcriptText?: string;
  transcriptSegments?: TranscriptSegment[];
  recordingConsent?: {
    status: RecordingConsentStatus;
    method?: RecordingConsentMethod;
    grantedAt?: string;
    disclosedAt?: string;
  };
  providerMetadata: Record<string, unknown>;
}

// ---------- scoring contract (implemented in lib/scoring.ts, owned by Agent E) ----------

export interface ScoringInput {
  call: Call;
  organization: Organization;
}

export interface ScoringResult {
  call_outcome: CallOutcome;
  failure_assessment: FailureAssessment;
  failure_confidence: number;
  failure_codes: string[];
  primary_failure_code: string | null;
  evidence: FailureEvidence[];
  assessor_kind: AssessorKind;
  engine_version: string;
  recommended_channel: RecommendedChannel;
  priority: 1 | 2 | 3 | 4 | 5;
}

/**
 * scoreCall must be a pure function: same (call, organization) always produces the same
 * ScoringResult, no network calls, no wall-clock reads inside the scoring logic itself
 * (pass `now` in if needed). This is what makes it fixture-testable.
 */
export type ScoreCallFn = (input: ScoringInput) => ScoringResult;
