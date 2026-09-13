/**
 * Fixed library of realistic Retell webhook sample payloads used by the demo "inject" pipeline
 * (app/api/demo/inject/route.ts and the /demo/settings "Test the pipeline" panel). Shapes match
 * what lib/normalize/retell.ts (`normalizeRetellPayload`) actually reads — see
 * https://docs.retellai.com/features/webhook-overview (events: call_started, call_ended,
 * call_analyzed) and https://docs.retellai.com/features/post-call-analysis-consumption for the
 * call_analysis fields.
 *
 * These are intentionally the ONLY payloads /api/demo/inject will ever accept (by fixtureId) —
 * it never accepts arbitrary raw payload JSON from a request. Do not remove ids without also
 * updating anything that references them by string.
 */

export interface RetellFixture {
  id: string;
  label: string;
  description: string;
  payload: Record<string, unknown>;
}

export const RETELL_SAMPLE_EVENTS: RetellFixture[] = [
  {
    id: "retell-bot-failure-call-analyzed",
    label: "Bot failure: ASR pipeline error",
    description:
      "call_analyzed where the assistant's speech recognition repeatedly fails and the call ends via an LLM/pipeline error, not a resolved request.",
    payload: {
      event: "call_analyzed",
      call: {
        call_id: "7f3a9c21b8e4d5f6a1b2c3d4e5f6a7b8",
        agent_id: "agent_brightside-frontdesk-v2",
        from_number: "+14155550123",
        to_number: "+18885552000",
        direction: "inbound",
        call_status: "ended",
        disconnection_reason: "error_llm_websocket_open",
        start_timestamp: 1789221731000,
        end_timestamp: 1789221793000,
        transcript_object: [
          { role: "agent", content: "Thanks for calling Brightside Dental, this is Mia, how can I help?" },
          { role: "user", content: "I need to reschedule my cleaning appointment." },
          { role: "agent", content: "Sorry, I'm having trouble understanding. Could you say that again?" },
          { role: "user", content: "I said I need to reschedule my appointment." },
          { role: "agent", content: "Sorry, I'm having trouble understanding. Could you say that again?" },
        ],
        call_analysis: {
          call_summary:
            "Caller wanted to reschedule a cleaning appointment. The assistant's speech recognition repeatedly failed to parse the request and looped the same clarification prompt; the call ended without resolving the reschedule.",
          call_successful: false,
          in_voicemail: false,
        },
      },
    },
  },
  {
    id: "retell-clean-success-call-analyzed",
    label: "Clean success: appointment confirmed",
    description: "call_analyzed for a smooth call that ends with a confirmed appointment and a normal hangup.",
    payload: {
      event: "call_analyzed",
      call: {
        call_id: "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d",
        agent_id: "agent_brightside-frontdesk-v2",
        from_number: "+14155550188",
        to_number: "+18885552000",
        direction: "inbound",
        call_status: "ended",
        disconnection_reason: "user_hangup",
        start_timestamp: 1789221900000,
        end_timestamp: 1789221965000,
        transcript_object: [
          { role: "agent", content: "Thanks for calling Brightside Dental, this is Mia, how can I help?" },
          { role: "user", content: "I'd like to book a cleaning for next week." },
          { role: "agent", content: "Sure, I have an opening next Tuesday at 2 PM, does that work?" },
          { role: "user", content: "Tuesday at 2 works great." },
          { role: "agent", content: "You're booked for Tuesday at 2 PM. Anything else?" },
          { role: "user", content: "Nope, that's all, thanks!" },
        ],
        call_analysis: {
          call_summary: "Caller booked a routine cleaning appointment for the following Tuesday at 2 PM.",
          call_successful: true,
          in_voicemail: false,
        },
      },
    },
  },
  {
    id: "retell-call-started",
    label: "Lifecycle: call started",
    description: "Early call_started event carrying only connection metadata, no analysis yet — shows the merge-safe partial-event path.",
    payload: {
      event: "call_started",
      call: {
        call_id: "9e8d7c6b5a4938271605f4e3d2c1b0a9",
        agent_id: "agent_brightside-frontdesk-v2",
        from_number: "+14155550111",
        to_number: "+18885552000",
        direction: "inbound",
        call_status: "ongoing",
        start_timestamp: 1789222100000,
      },
    },
  },
];

export function getRetellFixture(id: string): RetellFixture | undefined {
  return RETELL_SAMPLE_EVENTS.find((fixture) => fixture.id === id);
}
