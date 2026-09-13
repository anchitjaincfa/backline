import type { ScoringInput, ScoringResult, FailureEvidence, CallOutcome, RecommendedChannel } from "@/lib/types";

/**
 * Real, deterministic (v1) rule-based scoring engine. Pure function per the ScoreCallFn
 * contract in lib/types.ts: same (call, organization) always produces the same result, no
 * network calls, no wall-clock reads. This is intentionally rules-first rather than an LLM
 * call — deterministic, fixture-testable, and gives every classification a traceable reason
 * (see FailureEvidence), which is the whole point of "evidence-backed, correctable assessment"
 * from the plan review. A model-based assessor can be added later as `assessor_kind: "model"`
 * without changing this contract.
 */
const ENGINE_VERSION = "rules-v1";

const END_REASON_FAILURE_CODES: Record<string, { code: string; confidence: number }> = {
  "assistant-ended-call": { code: "insufficient_evidence", confidence: 0.3 },
  "assistant-error": { code: "tool_error", confidence: 0.85 },
  "transfer-failed": { code: "transfer_failed", confidence: 0.9 },
  "silence-timed-out": { code: "assistant_silence", confidence: 0.7 },
  "pipeline-error": { code: "provider_transport_failure", confidence: 0.85 },
};

const TRANSCRIPT_PATTERNS: Array<{ pattern: RegExp; code: string; confidence: number; channel: RecommendedChannel }> = [
  { pattern: /loop(ed|ing)? on the same question|repeated the same/i, code: "repeated_prompt_loop", confidence: 0.75, channel: "sms" },
  { pattern: /placeholder price|does not match current pricing|outdated (list|price)/i, code: "incorrect_business_information", confidence: 0.7, channel: "manual_call" },
  { pattern: /could not find an? (open )?slot|no slots? (were )?available|9 days out/i, code: "no_appointment_availability", confidence: 0.75, channel: "manual_call" },
  { pattern: /transfer (attempted|failed)|failed silently/i, code: "transfer_failed", confidence: 0.85, channel: "manual_call" },
  { pattern: /did not recognize urgency|not recognize urgency/i, code: "critical_entity_capture_failed", confidence: 0.8, channel: "manual_call" },
  { pattern: /could not find the appointment|call ended unresolved/i, code: "booking_not_completed", confidence: 0.7, channel: "manual_call" },
  { pattern: /no inventory access|never followed up/i, code: "tool_error", confidence: 0.6, channel: "sms" },
  { pattern: /did not offer (a callback|any alternative|a waitlist)/i, code: "after_hours_dead_end", confidence: 0.65, channel: "sms" },
  { pattern: /spam|solicitation/i, code: "spam_or_solicitation", confidence: 0.9, channel: "none" },
];

export function scoreCall(input: ScoringInput): ScoringResult {
  const { call } = input;
  const evidence: FailureEvidence[] = [];
  let callOutcome: CallOutcome = inferCallOutcome(call);
  let primaryCode: string | null = null;
  let confidence = 0.05;
  let channel: RecommendedChannel = "none";

  const endReasonMatch = call.provider_end_reason ? END_REASON_FAILURE_CODES[call.provider_end_reason] : undefined;
  if (endReasonMatch) {
    const match = endReasonMatch;
    primaryCode = match.code;
    confidence = match.confidence;
    evidence.push({
      code: match.code,
      confidence: match.confidence,
      attributable_to: "voice_provider",
      evidence_type: "provider_field",
      provider_field_path: "provider_end_reason",
      observed_value: call.provider_end_reason ?? undefined,
    });
    channel = "manual_call";
  }

  if (call.transcript_text) {
    for (const rule of TRANSCRIPT_PATTERNS) {
      if (rule.pattern.test(call.transcript_text)) {
        if (rule.confidence > confidence) {
          primaryCode = rule.code;
          confidence = rule.confidence;
          channel = rule.channel;
        }
        evidence.push({
          code: rule.code,
          confidence: rule.confidence,
          attributable_to: rule.code === "spam_or_solicitation" ? "caller" : "agent_config",
          evidence_type: "transcript_span",
          excerpt: call.transcript_text.slice(0, 200),
        });
      }
    }
  }

  // caller_nonfailure codes are informational, never drive failure_assessment up.
  const isNonFailureCode = primaryCode === "spam_or_solicitation";
  const failureCodes = primaryCode ? [primaryCode] : [];

  let failureAssessment: ScoringResult["failure_assessment"];
  if (isNonFailureCode || callOutcome === "spam") {
    failureAssessment = "none";
    primaryCode = null;
    confidence = Math.min(confidence, 0.1);
  } else if (callOutcome === "voicemail") {
    failureAssessment = "unknown";
    primaryCode = null;
    confidence = 0.2;
  } else if (primaryCode && confidence >= 0.6) {
    failureAssessment = "confirmed";
  } else if (primaryCode && confidence >= 0.35) {
    failureAssessment = "suspected";
  } else {
    failureAssessment = "none";
    primaryCode = null;
    confidence = Math.min(confidence, 0.1);
  }

  const priority: ScoringResult["priority"] = confidence > 0.75 ? 1 : confidence > 0.55 ? 2 : confidence > 0.35 ? 3 : 4;

  return {
    call_outcome: callOutcome,
    failure_assessment: failureAssessment,
    failure_confidence: Number(confidence.toFixed(3)),
    failure_codes: failureAssessment === "none" || failureAssessment === "unknown" ? [] : failureCodes,
    primary_failure_code: failureAssessment === "none" || failureAssessment === "unknown" ? null : primaryCode,
    evidence: failureAssessment === "none" || failureAssessment === "unknown" ? [] : evidence,
    assessor_kind: "rule",
    engine_version: ENGINE_VERSION,
    recommended_channel: failureAssessment === "confirmed" || failureAssessment === "suspected" ? channel : "none",
    priority,
  };
}

function inferCallOutcome(call: ScoringInput["call"]): CallOutcome {
  if (call.provider_status === "voicemail" || call.provider_end_reason === "voicemail") return "voicemail";
  if (!call.duration_ms || call.duration_ms < 5000) return "abandoned";
  if (call.transcript_text && /spam|solicitation/i.test(call.transcript_text)) return "spam";
  if (call.transcript_text && /booked|scheduled/i.test(call.transcript_text)) return "booked";
  if (call.transcript_text && /transfer/i.test(call.transcript_text)) return "transferred";
  return "answered";
}
