import type { RecommendedChannel } from "@/lib/types";

/**
 * Pure HTML/subject builder for the morning briefing email (Agent D / analytics+briefing
 * surface). Mirrors the "pure, testable" pattern used by lib/scoring.ts: no Supabase calls, no
 * wall-clock reads, no environment access in here — every piece of data (including "now") is
 * passed in by the caller, lib/briefing/deliver.ts, which does all the I/O via
 * lib/repositories/analytics.ts's getBriefingCandidateCases + getBriefingCaseEnrichment.
 * Deliberately has NO "server-only" import — it's safe (and used) from client components too
 * (see components/analytics/failure-code-chart.tsx reusing prettifyFailureCode).
 *
 * Compliance boundary (see lib/domain/compliance.ts): evaluateCommunicationPermission gates
 * outbound contact to a specific CALLER/contact on a consent-tracked channel (sms,
 * human_callback, ai_voice_callback). The briefing this file renders is an internal ops digest
 * to the BUSINESS OWNER about their own callers, not a message to any contact/recovery-case
 * subject — so building it does not go through evaluateCommunicationPermission. See
 * lib/briefing/deliver.ts for where that boundary is enforced/documented on the actual send.
 */

export interface BriefingCaseInput {
  caseId: string;
  callId: string;
  priority: 1 | 2 | 3 | 4 | 5;
  dueAt: string | null;
  recommendedChannel: RecommendedChannel;
  callerPhoneE164: string | null;
  callStartedAt: string | null;
  primaryFailureCode: string | null;
  failureConfidence: number | null;
  excerpt: string | null;
  estimatedValueAtRisk: number;
}

export interface BriefingContent {
  subject: string;
  html: string;
}

const CHANNEL_LABEL: Record<RecommendedChannel, string> = {
  manual_call: "Call back",
  sms: "Send a text",
  email: "Send an email",
  none: "No outbound action recommended",
};

const CHANNEL_ACCENT: Record<RecommendedChannel, string> = {
  manual_call: "#f5a524", // --color-signal-500
  sms: "#f5a524",
  email: "#f5a524",
  none: "#c6cddd", // --color-ink-200
};

const PRIORITY_ACCENT: Record<1 | 2 | 3 | 4 | 5, { bg: string; fg: string; label: string }> = {
  1: { bg: "#fdf1dc", fg: "#d9860a", label: "P1 · Most urgent" }, // signal-100 / signal-600
  2: { bg: "#fdf1dc", fg: "#d9860a", label: "P2 · Urgent" },
  3: { bg: "#e6e9f1", fg: "#445074", label: "P3 · Moderate" }, // ink-100 / ink-500
  4: { bg: "#e6e9f1", fg: "#6b7797", label: "P4 · Low" },
  5: { bg: "#e6e9f1", fg: "#9aa4bd", label: "P5 · Lowest" },
};

export function buildBriefingHtml(
  cases: BriefingCaseInput[],
  organizationName: string,
  cutoff: Date,
  options: { timezone?: string } = {}
): BriefingContent {
  const timezone = options.timezone ?? "UTC";
  const sorted = [...cases].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const aDue = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    const bDue = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
    return aDue - bDue;
  });

  const count = sorted.length;
  const totalAtRisk = sorted.reduce((sum, c) => sum + c.estimatedValueAtRisk, 0);
  const subject = buildSubject(count, totalAtRisk, organizationName);
  const dateLabel = formatDateInTimeZone(cutoff, timezone);

  const html = renderShell({
    organizationName,
    dateLabel,
    count,
    totalAtRisk,
    body: count === 0 ? renderAllCaughtUp() : sorted.map((c) => renderCaseCard(c, timezone)).join("\n"),
  });

  return { subject, html };
}

function buildSubject(count: number, totalAtRisk: number, organizationName: string): string {
  if (count === 0) {
    return `Backline: all caught up at ${organizationName} — no calls need attention today`;
  }
  const callWord = count === 1 ? "call" : "calls";
  return `Backline: ${count} ${callWord} need your attention at ${organizationName} (${formatMoney(totalAtRisk)} at risk)`;
}

function renderShell(params: { organizationName: string; dateLabel: string; count: number; totalAtRisk: number; body: string }): string {
  const { organizationName, dateLabel, count, totalAtRisk, body } = params;
  const summaryHtml =
    count === 0
      ? "No calls need your attention today — every open case is inside its SLA."
      : `<strong>${count} call${count === 1 ? "" : "s"}</strong> need your attention today, with an estimated <strong>${formatMoney(
          totalAtRisk
        )}</strong> in booking value at risk if they go unanswered.`;

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:#f6f7fb;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f6f7fb;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background-color:#ffffff;border:1px solid #e6e9f1;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="background-color:#0b0f1a;padding:20px 28px;">
                <div style="color:#f5a524;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Backline</div>
                <div style="color:#f6f7fb;font-size:18px;font-weight:600;margin-top:4px;">Morning briefing &middot; ${escapeHtml(organizationName)}</div>
                <div style="color:#9aa4bd;font-size:12px;margin-top:2px;">${escapeHtml(dateLabel)}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 28px 4px 28px;">
                <div style="font-size:16px;font-weight:600;color:#0b0f1a;">Good morning.</div>
                <div style="font-size:14px;color:#1d2740;margin-top:4px;line-height:1.5;">${summaryHtml}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 28px 24px 28px;">
                ${body}
              </td>
            </tr>
            <tr>
              <td style="background-color:#f6f7fb;border-top:1px solid #e6e9f1;padding:16px 28px;">
                <div style="font-size:11px;color:#6b7797;line-height:1.5;">
                  Dollar figures are estimates (configured average ticket &times; open cases), not confirmed revenue. Sent by
                  Backline's production briefing pipeline for ${escapeHtml(organizationName)}.
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderAllCaughtUp(): string {
  return `<div style="padding:24px 0;text-align:center;color:#6b7797;font-size:13px;">
    <div style="font-size:28px;line-height:1;margin-bottom:8px;">&#10003;</div>
    Nothing waiting on a human right now. New failed or ambiguous calls will show up here as soon as they come in.
  </div>`;
}

function renderCaseCard(c: BriefingCaseInput, timezone: string): string {
  const priority = PRIORITY_ACCENT[c.priority];
  const channelLabel = CHANNEL_LABEL[c.recommendedChannel];
  const channelAccent = CHANNEL_ACCENT[c.recommendedChannel];
  const dueLabel = c.dueAt ? `Due by ${formatTimeInTimeZone(new Date(c.dueAt), timezone)}` : "No SLA due time set";
  const codeLabel = c.primaryFailureCode ? prettifyFailureCode(c.primaryFailureCode) : "Needs manual review";
  const confidenceLabel = c.failureConfidence != null ? `${Math.round(c.failureConfidence * 100)}% confidence` : "";
  const excerptHtml = c.excerpt
    ? `<div style="margin-top:6px;padding:8px 10px;background-color:#f6f7fb;border-left:3px solid #c6cddd;border-radius:4px;font-size:12px;color:#1d2740;font-style:italic;">&ldquo;${escapeHtml(
        truncate(c.excerpt, 220)
      )}&rdquo;</div>`
    : "";

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e6e9f1;border-radius:10px;margin-bottom:12px;">
    <tr>
      <td style="padding:14px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td>
              <span style="display:inline-block;background-color:${priority.bg};color:${priority.fg};font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;">${priority.label}</span>
            </td>
            <td align="right">
              <span style="font-size:11px;font-weight:600;color:#e0453f;">${escapeHtml(dueLabel)}</span>
            </td>
          </tr>
        </table>
        <div style="margin-top:8px;font-size:13px;font-weight:600;color:#0b0f1a;">${escapeHtml(maskPhoneNumber(c.callerPhoneE164))}</div>
        <div style="font-size:11px;color:#6b7797;margin-top:1px;">${
          c.callStartedAt ? `Called ${escapeHtml(formatTimeInTimeZone(new Date(c.callStartedAt), timezone))}` : "Call time unknown"
        }</div>
        <div style="margin-top:8px;font-size:12px;color:#1d2740;">
          <strong>Why it's here:</strong> ${escapeHtml(codeLabel)}${confidenceLabel ? ` — ${escapeHtml(confidenceLabel)}` : ""}
        </div>
        ${excerptHtml}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;">
          <tr>
            <td>
              <div style="font-size:11px;color:#6b7797;">Estimated value at risk</div>
              <div style="font-size:14px;font-weight:700;color:#0b0f1a;">${formatMoney(c.estimatedValueAtRisk)}</div>
            </td>
            <td align="right">
              <span style="display:inline-block;background-color:${channelAccent};color:#0b0f1a;font-size:12px;font-weight:700;padding:6px 12px;border-radius:8px;">${escapeHtml(
    channelLabel
  )}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>`;
}

// ---------- pure helpers (exported for reuse/testability, e.g. components/analytics/failure-code-chart.tsx) ----------

export function prettifyFailureCode(code: string): string {
  return code
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function maskPhoneNumber(e164: string | null | undefined): string {
  if (!e164) return "Unknown caller";
  const digits = e164.replace(/\D/g, "");
  if (digits.length < 7) return "Caller";
  const last4 = digits.slice(-4);
  const hasCountryCode = digits.length === 11;
  const countryCode = hasCountryCode ? digits.slice(0, 1) : "";
  const areaCode = digits.slice(hasCountryCode ? 1 : 0, (hasCountryCode ? 1 : 0) + 3);
  const plusPrefix = e164.trim().startsWith("+") ? "+" : "";
  return `${plusPrefix}${countryCode}${countryCode ? " " : ""}(${areaCode}) ***-${last4}`;
}

function formatMoney(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateInTimeZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(date);
  }
}

function formatTimeInTimeZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
  }
}
