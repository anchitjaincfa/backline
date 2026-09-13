import type { NormalizedCallEvent, TranscriptSegment } from "@/lib/types";

/**
 * Vapi -> NormalizedCallEvent. Shape reference: https://docs.vapi.ai/server-url/events
 * (message.type "status-update" and "end-of-call-report") and
 * https://docs.vapi.ai/security-and-privacy/recording-consent-plan for consent metadata.
 *
 * This is shape translation ONLY. It must never decide which field wins when merged with an
 * existing call row — that's lib/domain/ingestion.ts's mergeNormalizedCall. Fields this
 * particular event genuinely doesn't carry must be left `undefined`, never guessed.
 */
export function normalizeVapiPayload(params: {
  providerConnectionId: string;
  body: Record<string, unknown>;
}): NormalizedCallEvent {
  const { providerConnectionId, body } = params;
  const message = (body.message ?? {}) as Record<string, unknown>;
  const call = (message.call ?? body.call ?? {}) as Record<string, unknown>;
  const artifact = (message.artifact ?? {}) as Record<string, unknown>;
  const analysis = (message.analysis ?? {}) as Record<string, unknown>;
  const type = String(message.type ?? "unknown");

  const providerCallId = String(call.id ?? "");
  const timestamp = typeof message.timestamp === "number" ? new Date(message.timestamp).toISOString() : undefined;

  const transcriptSegments = normalizeVapiArtifactMessages(artifact.messages);
  const transcriptText =
    typeof analysis.summary === "string"
      ? (analysis.summary as string)
      : transcriptSegments?.map((s) => `${s.role}: ${s.text}`).join("\n");

  const compliance = (call.compliance ?? (body as Record<string, unknown>).compliance ?? {}) as Record<
    string,
    unknown
  >;
  const recordingConsent = compliance.recordingConsent as Record<string, unknown> | undefined;

  return {
    provider: "vapi",
    providerConnectionId,
    providerCallId,
    eventType: type,
    // Vapi doesn't document a universal per-event id, so the key is derived: event type + call
    // id + timestamp when present, falling back to a payload hash the caller computes and
    // appends. The call-level (provider_connection_id, provider_call_id) unique constraint is
    // the real safety net if this key collides.
    providerEventKey: `${type}:${providerCallId}:${message.timestamp ?? ""}`,
    providerOccurredAt: timestamp,
    fromE164: typeof call.customer === "object" ? ((call.customer as Record<string, unknown>).number as string) : undefined,
    toE164: typeof call.phoneNumber === "object" ? ((call.phoneNumber as Record<string, unknown>).number as string) : undefined,
    externalAgentId: typeof call.assistantId === "string" ? (call.assistantId as string) : undefined,
    providerStatus: typeof call.status === "string" ? (call.status as string) : undefined,
    providerEndReason: typeof message.endedReason === "string" ? (message.endedReason as string) : undefined,
    startedAt: typeof call.startedAt === "string" ? (call.startedAt as string) : undefined,
    endedAt: typeof call.endedAt === "string" ? (call.endedAt as string) : undefined,
    durationMs:
      typeof call.startedAt === "string" && typeof call.endedAt === "string"
        ? new Date(call.endedAt as string).getTime() - new Date(call.startedAt as string).getTime()
        : undefined,
    transcriptText,
    transcriptSegments,
    recordingConsent: recordingConsent
      ? {
          status: recordingConsent.type === "granted" ? "granted" : recordingConsent.type === "denied" ? "declined" : "unknown",
          grantedAt: typeof recordingConsent.grantedAt === "string" ? (recordingConsent.grantedAt as string) : undefined,
        }
      : undefined,
    providerMetadata: body,
  };
}

function normalizeVapiArtifactMessages(raw: unknown): TranscriptSegment[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  let offset = 0;
  return raw
    .filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null)
    .map((m) => {
      const text = typeof m.message === "string" ? m.message : "";
      const seg: TranscriptSegment = {
        role: m.role === "user" ? "caller" : m.role === "bot" || m.role === "assistant" ? "agent" : "system",
        text,
        offset_ms: offset,
      };
      offset += Math.max(500, text.length * 40);
      return seg;
    });
}
