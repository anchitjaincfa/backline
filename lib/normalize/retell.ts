import type { NormalizedCallEvent, TranscriptSegment } from "@/lib/types";

/**
 * Retell -> NormalizedCallEvent. Shape reference: https://docs.retellai.com/features/webhook-overview
 * (events: call_started, call_ended, call_analyzed — all sharing the same call_id) and
 * https://docs.retellai.com/features/post-call-analysis-consumption for call_analysis fields.
 * Retell retries webhook delivery up to 3 times on non-2xx within a 10s timeout, so
 * `providerEventKey` must be stable across retries of the *same* logical event.
 *
 * Shape translation ONLY — see the note in vapi.ts about merge authority living elsewhere.
 */
export function normalizeRetellPayload(params: {
  providerConnectionId: string;
  body: Record<string, unknown>;
}): NormalizedCallEvent {
  const { providerConnectionId, body } = params;
  const event = String(body.event ?? "unknown");
  const call = (body.call ?? {}) as Record<string, unknown>;
  const analysis = (call.call_analysis ?? {}) as Record<string, unknown>;

  const providerCallId = String(call.call_id ?? "");
  const transcriptSegments = normalizeRetellTranscript(call.transcript_object);

  return {
    provider: "retell",
    providerConnectionId,
    providerCallId,
    eventType: event,
    // Stable across Retell's up-to-3 retries of the same event: event name + call id only
    // (no per-attempt nonce). Retell documents call_started/call_ended/call_analyzed as
    // separate, once-per-call logical events, so this key does not need a timestamp.
    providerEventKey: `${event}:${providerCallId}`,
    externalAgentId: typeof call.agent_id === "string" ? (call.agent_id as string) : undefined,
    fromE164: typeof call.from_number === "string" ? (call.from_number as string) : undefined,
    toE164: typeof call.to_number === "string" ? (call.to_number as string) : undefined,
    direction: call.direction === "outbound" ? "outbound" : call.direction === "inbound" ? "inbound" : undefined,
    providerStatus: typeof call.call_status === "string" ? (call.call_status as string) : undefined,
    providerEndReason:
      typeof call.disconnection_reason === "string" ? (call.disconnection_reason as string) : undefined,
    startedAt: typeof call.start_timestamp === "number" ? new Date(call.start_timestamp as number).toISOString() : undefined,
    endedAt: typeof call.end_timestamp === "number" ? new Date(call.end_timestamp as number).toISOString() : undefined,
    durationMs:
      typeof call.start_timestamp === "number" && typeof call.end_timestamp === "number"
        ? (call.end_timestamp as number) - (call.start_timestamp as number)
        : undefined,
    // call_ended intentionally does NOT carry call_analysis per Retell's docs; only
    // call_analyzed does. Leaving transcriptText/summary undefined on call_ended is correct,
    // not a bug — mergeNormalizedCall must not treat that as "clear the existing value."
    transcriptText: event === "call_analyzed" ? (typeof analysis.call_summary === "string" ? (analysis.call_summary as string) : undefined) : undefined,
    transcriptSegments: event === "call_analyzed" ? transcriptSegments : undefined,
    recordingConsent:
      event === "call_analyzed"
        ? {
            // Retell does not document a universal call-recording-consent field equivalent to
            // Vapi's compliance.recordingConsent (see planning notes) — map to "unknown" rather
            // than fabricate a status, and let a human/manual entry override it if needed.
            status: "provider_unavailable" as const,
          }
        : undefined,
    providerMetadata: body,
  };
}

function normalizeRetellTranscript(raw: unknown): TranscriptSegment[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  let offset = 0;
  return raw
    .filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null)
    .map((m) => {
      const text = typeof m.content === "string" ? m.content : "";
      const seg: TranscriptSegment = {
        role: m.role === "agent" ? "agent" : m.role === "user" ? "caller" : "system",
        text,
        offset_ms: offset,
      };
      offset += Math.max(500, text.length * 40);
      return seg;
    });
}
