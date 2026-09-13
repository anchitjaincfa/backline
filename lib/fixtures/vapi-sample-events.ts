/**
 * Fixed library of realistic Vapi webhook sample payloads used by the demo "inject" pipeline
 * (app/api/demo/inject/route.ts and the /demo/settings "Test the pipeline" panel). Shapes match
 * what lib/normalize/vapi.ts (`normalizeVapiPayload`) actually reads — see
 * https://docs.vapi.ai/server-url/events (message.type "end-of-call-report") and
 * https://docs.vapi.ai/security-and-privacy/recording-consent-plan for the compliance block.
 *
 * These are intentionally the ONLY payloads /api/demo/inject will ever accept (by fixtureId) —
 * it never accepts arbitrary raw payload JSON from a request. Do not remove ids without also
 * updating anything that references them by string.
 */

export interface VapiFixture {
  id: string;
  label: string;
  description: string;
  payload: Record<string, unknown>;
}

export const VAPI_SAMPLE_EVENTS: VapiFixture[] = [
  {
    id: "vapi-bot-failure-end-of-call-report",
    label: "Bot failure: stuck clarification loop",
    description:
      "end-of-call-report where the assistant repeatedly fails to parse the caller's address and loops the same prompt until the caller hangs up.",
    payload: {
      message: {
        type: "end-of-call-report",
        timestamp: 1789221731000,
        call: {
          id: "8f3d2b1a-9c4e-4f2a-b7d1-1a2b3c4d5e6f",
          assistantId: "asst_northline-dispatch-v3",
          status: "ended",
          startedAt: "2026-09-12T14:02:11.000Z",
          endedAt: "2026-09-12T14:06:47.000Z",
          customer: { number: "+14155550142" },
          phoneNumber: { number: "+18885551000" },
          compliance: {
            recordingConsent: { type: "granted", grantedAt: "2026-09-12T14:02:13.000Z" },
          },
        },
        endedReason: "pipeline-error-openai-llm-failed",
        artifact: {
          messages: [
            { role: "bot", message: "Thanks for calling Northline Heating and Air, this is Ava, how can I help you today?" },
            { role: "user", message: "Yeah my furnace is making a weird noise and it's not heating right." },
            { role: "bot", message: "I'm sorry, I didn't quite catch that. Could you repeat your service address?" },
            { role: "user", message: "I just told you, it's my furnace, it's broken." },
            { role: "bot", message: "I'm sorry, I didn't quite catch that. Could you repeat your service address?" },
            { role: "user", message: "This is useless, forget it." },
          ],
        },
        analysis: {
          summary:
            "Caller reported a malfunctioning furnace. The assistant failed to parse the caller's address after two attempts and looped the same clarification prompt, causing the caller to hang up without a booking.",
        },
      },
    },
  },
  {
    id: "vapi-clean-success-end-of-call-report",
    label: "Clean success: appointment booked",
    description: "end-of-call-report for a smooth call that ends with a confirmed technician appointment.",
    payload: {
      message: {
        type: "end-of-call-report",
        timestamp: 1789221900000,
        call: {
          id: "2b7e9f10-4a3c-4d5e-8f1a-9c2b3d4e5f60",
          assistantId: "asst_northline-dispatch-v3",
          status: "ended",
          startedAt: "2026-09-12T15:10:02.000Z",
          endedAt: "2026-09-12T15:13:41.000Z",
          customer: { number: "+14155550199" },
          phoneNumber: { number: "+18885551000" },
          compliance: {
            recordingConsent: { type: "granted", grantedAt: "2026-09-12T15:10:04.000Z" },
          },
        },
        endedReason: "customer-ended-call",
        artifact: {
          messages: [
            { role: "bot", message: "Thanks for calling Northline Heating and Air, this is Ava, how can I help you today?" },
            { role: "user", message: "Hi, I need someone to come look at my AC unit, it's not cooling." },
            { role: "bot", message: "I can help with that. Can I get your service address and a good callback number?" },
            { role: "user", message: "Sure, it's 481 Ridgewood Lane, and this number is fine." },
            { role: "bot", message: "Great, I've got a technician available tomorrow between 9 and 11 AM. Does that work?" },
            { role: "user", message: "Yes, that works perfectly, thank you." },
            { role: "bot", message: "You're all set for tomorrow 9 to 11 AM. Have a great day!" },
          ],
        },
        analysis: {
          summary:
            "Caller requested AC repair service. Assistant collected address and callback number and booked a technician appointment for the next day between 9-11 AM.",
        },
      },
    },
  },
  {
    id: "vapi-voicemail-silence-timeout",
    label: "No answer: silence timeout",
    description: "end-of-call-report where the caller never responds after the greeting and the call times out.",
    payload: {
      message: {
        type: "end-of-call-report",
        timestamp: 1789222040000,
        call: {
          id: "5c1d8e20-3f4a-4b5c-9d6e-7f8a9b0c1d2e",
          assistantId: "asst_northline-dispatch-v3",
          status: "ended",
          startedAt: "2026-09-12T16:00:00.000Z",
          endedAt: "2026-09-12T16:00:18.000Z",
          customer: { number: "+14155550177" },
          phoneNumber: { number: "+18885551000" },
          compliance: {
            recordingConsent: { type: "denied" },
          },
        },
        endedReason: "silence-timed-out",
        artifact: {
          messages: [
            { role: "bot", message: "Thanks for calling Northline Heating and Air, this is Ava, how can I help you today?" },
          ],
        },
        analysis: {
          summary: "Caller did not respond after the greeting; call ended due to a silence timeout.",
        },
      },
    },
  },
];

export function getVapiFixture(id: string): VapiFixture | undefined {
  return VAPI_SAMPLE_EVENTS.find((fixture) => fixture.id === id);
}
