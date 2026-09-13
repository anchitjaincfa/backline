import "server-only";
import { Resend } from "resend";
import { getServiceClient } from "@/lib/supabase/service-client";
import { getBriefingCandidateCases, getBriefingCaseEnrichment } from "@/lib/repositories/analytics";
import { buildBriefingHtml, type BriefingCaseInput } from "@/lib/briefing/render";
import { VERTICAL_AVG_TICKET } from "@/lib/config/verticals";
import type { BriefingRun, DeliveryMode, MessageDelivery, RecommendedChannel, Vertical } from "@/lib/types";

/**
 * All I/O for the morning briefing: fetching candidate cases + enrichment (via
 * lib/repositories/analytics.ts — never ad hoc queries for that data), calling the pure
 * lib/briefing/render.ts builder, persisting briefing_runs, and — for provider_test/real modes
 * — calling Resend and persisting message_deliveries. This module (plus lib/briefing/render.ts,
 * which never touches the DB) is the ONLY writer of briefing_runs / message_deliveries anywhere
 * in the app; pages/components call deliverBriefing / getDeliveryHistory / getTodaysBriefingRun,
 * never the tables directly.
 *
 * Compliance boundary (see lib/domain/compliance.ts's evaluateCommunicationPermission): that
 * function gates outbound contact to a specific CALLER/contact on a consent-tracked channel
 * (sms, human_callback, ai_voice_callback). The send below is a daily ops digest to the
 * BUSINESS OWNER's own inbox about their own callers — it is not a message to any
 * contact/recovery-case subject, so it intentionally does NOT call
 * evaluateCommunicationPermission. If this module is ever extended to also message a caller
 * directly (e.g. an automated "we're on it" text), THAT send must go through
 * evaluateCommunicationPermission first; the org-level briefing send must not and does not.
 */

const RENDERER_VERSION = "briefing-v1";
const RESEND_TEST_ADDRESS = "delivered@resend.dev";
const REAL_SEND_HOURLY_LIMIT = 3;
const SENT_STATUSES = new Set<MessageDelivery["status"]>(["sent", "delivered", "queued"]);

let resendClient: Resend | null = null;
function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resendClient) resendClient = new Resend(apiKey);
  return resendClient;
}

export interface DeliverBriefingParams {
  organizationId: string;
  mode: DeliveryMode;
  destinationEmail?: string;
}

export async function deliverBriefing(params: DeliverBriefingParams): Promise<MessageDelivery> {
  const { organizationId, mode } = params;
  if (mode === "real" && !params.destinationEmail) {
    throw new Error("destinationEmail is required for mode 'real'.");
  }

  const db = getServiceClient();
  const now = new Date();

  const { data: org, error: orgError } = await db
    .from("organizations")
    .select("name, timezone, vertical")
    .eq("id", organizationId)
    .single();
  if (orgError || !org) throw new Error(`Organization not found: ${orgError?.message}`);

  const briefingDate = formatDateKeyInTimeZone(now, org.timezone);
  const cutoff = now;

  const rawCases = await getBriefingCandidateCases(organizationId, cutoff);
  const caseIds: string[] = rawCases.map((row) => row.id as string);
  const { recommendedChannelByCase, assessmentByCall } = await getBriefingCaseEnrichment(organizationId, caseIds);

  const avgTicket = VERTICAL_AVG_TICKET[(org.vertical as Vertical) ?? "hvac"] ?? 400;

  const caseInputs: BriefingCaseInput[] = rawCases.map((row) => {
    type CallRelation = { transcript_text: string | null; from_e164: string | null; started_at: string | null };
    const rel = row.calls as CallRelation | CallRelation[] | null;
    const call = Array.isArray(rel) ? (rel[0] ?? null) : rel;
    const assessment = assessmentByCall[row.call_id as string];

    return {
      caseId: row.id as string,
      callId: row.call_id as string,
      priority: row.priority as 1 | 2 | 3 | 4 | 5,
      dueAt: (row.due_at as string | null) ?? null,
      recommendedChannel: (recommendedChannelByCase[row.id as string] as RecommendedChannel | undefined) ?? "none",
      callerPhoneE164: call?.from_e164 ?? null,
      callStartedAt: call?.started_at ?? null,
      primaryFailureCode: assessment?.primaryFailureCode ?? null,
      failureConfidence: assessment?.failureConfidence ?? null,
      excerpt: assessment?.excerpt ?? null,
      estimatedValueAtRisk: avgTicket,
    };
  });

  const { subject, html } = buildBriefingHtml(caseInputs, org.name, cutoff, { timezone: org.timezone });

  const { data: briefingRun, error: upsertError } = await db
    .from("briefing_runs")
    .upsert(
      {
        organization_id: organizationId,
        briefing_date: briefingDate,
        timezone: org.timezone,
        subject,
        html_snapshot: html,
        status: "rendered",
        cutoff_at: cutoff.toISOString(),
        case_ids: caseIds,
        renderer_version: RENDERER_VERSION,
      },
      { onConflict: "organization_id,briefing_date,renderer_version" }
    )
    .select("*")
    .single();
  if (upsertError || !briefingRun) throw new Error(`Failed to persist briefing run: ${upsertError?.message}`);

  if (mode === "preview") {
    return upsertDelivery({
      organization_id: organizationId,
      briefing_run_id: briefingRun.id as string,
      destination_email: null,
      mode: "preview",
      provider: "none",
      provider_message_id: null,
      status: "previewed",
      idempotency_key: `briefing:${organizationId}:${briefingDate}:preview`,
    });
  }

  const destinationEmail = mode === "real" ? params.destinationEmail! : RESEND_TEST_ADDRESS;
  const idempotencyKey = `briefing:${organizationId}:${briefingDate}:${destinationEmail}`;

  // If this exact (org, date, destination) already succeeded, don't send again — just return
  // that row. A prior "skipped_not_configured" or "failed" row is NOT treated as already-sent
  // (the idempotency key is deterministic per day, so a retry after configuring Resend, or
  // after a transient send failure, must still be able to go through).
  const existing = await findDeliveryByIdempotencyKey(idempotencyKey);
  if (existing && SENT_STATUSES.has(existing.status)) {
    return existing;
  }

  const resend = getResendClient();
  if (!resend) {
    return upsertDelivery({
      organization_id: organizationId,
      briefing_run_id: briefingRun.id as string,
      destination_email: destinationEmail,
      mode,
      provider: "none",
      provider_message_id: null,
      status: "skipped_not_configured",
      idempotency_key: idempotencyKey,
    });
  }

  if (mode === "real") {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    // Rate-limit real sends per org (message_deliveries.created_at, like every other row-level
    // table in this schema, exists on the table even though it isn't in the hand-maintained
    // MessageDelivery TS interface in lib/types.ts — we only rely on it internally here).
    const { count, error: countError } = await db
      .from("message_deliveries")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("mode", "real")
      .gte("created_at", since);
    if (countError) throw new Error(`Failed to check send rate limit: ${countError.message}`);
    if ((count ?? 0) >= REAL_SEND_HOURLY_LIMIT) {
      throw new Error(
        `Rate limited: this organization has already sent ${count} real briefing emails in the last hour (limit ${REAL_SEND_HOURLY_LIMIT}).`
      );
    }
  }

  try {
    // Idempotency key goes in the request headers, not a second-argument options object —
    // that's the actual pinned resend@4.0.1 CreateEmailOptions shape (the initial guess of a
    // separate {idempotencyKey} options param doesn't exist on this SDK version's type).
    const { data: sendResult, error: sendError } = await resend.emails.send({
      from: "Backline Briefing <onboarding@resend.dev>",
      to: [destinationEmail],
      subject,
      html,
      headers: { "Idempotency-Key": idempotencyKey },
    });
    if (sendError || !sendResult) {
      console.error("[deliverBriefing] Resend returned an error", sendError);
      return upsertDelivery({
        organization_id: organizationId,
        briefing_run_id: briefingRun.id as string,
        destination_email: destinationEmail,
        mode,
        provider: "resend",
        provider_message_id: null,
        status: "failed",
        idempotency_key: idempotencyKey,
      });
    }
    return upsertDelivery({
      organization_id: organizationId,
      briefing_run_id: briefingRun.id as string,
      destination_email: destinationEmail,
      mode,
      provider: "resend",
      provider_message_id: sendResult.id,
      status: "sent",
      idempotency_key: idempotencyKey,
    });
  } catch (err) {
    console.error("[deliverBriefing] Resend send threw", err);
    return upsertDelivery({
      organization_id: organizationId,
      briefing_run_id: briefingRun.id as string,
      destination_email: destinationEmail,
      mode,
      provider: "resend",
      provider_message_id: null,
      status: "failed",
      idempotency_key: idempotencyKey,
    });
  }
}

/**
 * Re-fetches the briefing_runs row deliverBriefing just persisted, for display (its
 * html_snapshot/subject) — deliverBriefing itself returns a MessageDelivery, not a BriefingRun,
 * per the frozen deliverBriefing(...) : Promise<MessageDelivery> contract.
 */
export async function getTodaysBriefingRun(organizationId: string): Promise<BriefingRun | null> {
  const db = getServiceClient();
  const { data: org } = await db.from("organizations").select("timezone").eq("id", organizationId).single();
  const timezone = org?.timezone ?? "UTC";
  const briefingDate = formatDateKeyInTimeZone(new Date(), timezone);
  const { data, error } = await db
    .from("briefing_runs")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("briefing_date", briefingDate)
    .eq("renderer_version", RENDERER_VERSION)
    .maybeSingle();
  if (error) throw new Error(`Failed to load today's briefing run: ${error.message}`);
  return (data as BriefingRun | null) ?? null;
}

export interface DeliveryHistoryRow {
  id: string;
  destinationEmail: string | null;
  mode: DeliveryMode;
  provider: "resend" | "none";
  providerMessageId: string | null;
  status: MessageDelivery["status"];
  briefingDate: string;
  subject: string;
}

export async function getDeliveryHistory(organizationId: string, limit = 15): Promise<DeliveryHistoryRow[]> {
  const db = getServiceClient();
  const { data, error } = await db
    .from("message_deliveries")
    .select("id, destination_email, mode, provider, provider_message_id, status, created_at, briefing_runs(briefing_date, subject)")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load delivery history: ${error.message}`);

  type BriefingRunSummary = { briefing_date: string; subject: string };
  return (data ?? []).map((row) => {
    const rel = row.briefing_runs as BriefingRunSummary | BriefingRunSummary[] | null;
    const run = Array.isArray(rel) ? (rel[0] ?? null) : rel;
    return {
      id: row.id as string,
      destinationEmail: row.destination_email as string | null,
      mode: row.mode as DeliveryMode,
      provider: row.provider as "resend" | "none",
      providerMessageId: row.provider_message_id as string | null,
      status: row.status as MessageDelivery["status"],
      briefingDate: run?.briefing_date ?? "",
      subject: run?.subject ?? "",
    };
  });
}

async function findDeliveryByIdempotencyKey(idempotencyKey: string): Promise<MessageDelivery | null> {
  const db = getServiceClient();
  const { data } = await db.from("message_deliveries").select("*").eq("idempotency_key", idempotencyKey).maybeSingle();
  return (data as MessageDelivery | null) ?? null;
}

async function upsertDelivery(row: {
  organization_id: string;
  briefing_run_id: string;
  destination_email: string | null;
  mode: DeliveryMode;
  provider: "resend" | "none";
  provider_message_id: string | null;
  status: MessageDelivery["status"];
  idempotency_key: string;
}): Promise<MessageDelivery> {
  const db = getServiceClient();
  const { data, error } = await db.from("message_deliveries").upsert(row, { onConflict: "idempotency_key" }).select("*").single();
  if (error || !data) throw new Error(`Failed to persist message delivery: ${error?.message}`);
  return data as MessageDelivery;
}

function formatDateKeyInTimeZone(date: Date, timeZone: string): string {
  try {
    // en-CA formats as YYYY-MM-DD, matching briefing_runs.briefing_date's DATE column.
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
