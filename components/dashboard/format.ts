import type { CallDirection, TranscriptSegment, RecommendedChannel } from "@/lib/types";

/** Masks a caller's number down to the last 4 digits, appending a contact name if known. */
export function maskCaller(
  direction: CallDirection,
  from: string | null,
  to: string | null,
  displayName: string | null
): string {
  const raw = direction === "outbound" ? to ?? from : from ?? to;
  const digits = raw?.replace(/\D/g, "") ?? "";
  const last4 = digits.slice(-4);
  const masked = last4 ? `•••• ${last4}` : "Unknown number";
  return displayName ? `${masked} — ${displayName}` : masked;
}

/** Builds a short preview from transcript segments (preferred) or raw transcript text. */
export function transcriptSnippet(text: string | null, segments: TranscriptSegment[], maxLen = 140): string {
  const joined = segments.length ? segments.map((s) => s.text).join(" ") : text ?? "";
  if (!joined.trim()) return "No transcript available.";
  return joined.length > maxLen ? `${joined.slice(0, maxLen).trimEnd()}…` : joined;
}

/** "12m ago" / "in 12m" style relative time, coarsening to hours then days. */
export function formatRelativeTime(iso: string | null): string {
  if (!iso) return "—";
  const diffMs = Date.now() - new Date(iso).getTime();
  const abs = Math.abs(diffMs);
  const minutes = Math.round(abs / 60_000);
  const hours = Math.round(abs / 3_600_000);
  const days = Math.round(abs / 86_400_000);

  if (minutes < 1) return "just now";
  const label = minutes < 60 ? `${minutes}m` : hours < 24 ? `${hours}h` : `${days}d`;
  return diffMs >= 0 ? `${label} ago` : `in ${label}`;
}

/** Formats a recovery case's due_at as "overdue by 12m" / "due in 12m", flagging overdue. */
export function formatDueStatus(dueAt: string | null): { label: string; overdue: boolean } | null {
  if (!dueAt) return null;
  const overdue = Date.now() > new Date(dueAt).getTime();
  const rel = formatRelativeTime(dueAt).replace(" ago", "").replace("in ", "");
  return { label: overdue ? `overdue by ${rel}` : `due in ${rel}`, overdue };
}

export const CHANNEL_LABELS: Record<RecommendedChannel, string> = {
  manual_call: "Call back",
  sms: "Send SMS",
  email: "Send email",
  none: "No action needed",
};