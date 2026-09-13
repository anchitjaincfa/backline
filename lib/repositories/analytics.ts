import "server-only";
import { getServiceClient } from "@/lib/supabase/service-client";

/**
 * Frozen analytics query contract (Codex round-3/4: agents must not add ad hoc SQL views or
 * queries outside this module — if a chart needs data this file doesn't expose, extend this
 * file, don't query Postgres directly from a page component). Every function is scoped to one
 * organizationId; there is no cross-tenant aggregation anywhere in this app.
 */

export async function getCallVolumeByDate(organizationId: string, days = 14) {
  const db = getServiceClient();
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await db
    .from("calls")
    .select("started_at, id")
    .eq("organization_id", organizationId)
    .gte("started_at", since);
  if (error) throw new Error(error.message);
  const byDate: Record<string, number> = {};
  for (const row of data ?? []) {
    if (!row.started_at) continue;
    const day = row.started_at.slice(0, 10);
    byDate[day] = (byDate[day] ?? 0) + 1;
  }
  return byDate;
}

export async function getRecoveryFunnel(organizationId: string) {
  const db = getServiceClient();
  const { data, error } = await db.from("recovery_cases").select("recovery_state").eq("organization_id", organizationId);
  if (error) throw new Error(error.message);
  const counts: Record<string, number> = { unassigned: 0, assigned: 0, attempted: 0, reached: 0, recovered: 0, unrecoverable: 0 };
  for (const row of data ?? []) counts[row.recovery_state] = (counts[row.recovery_state] ?? 0) + 1;
  return counts;
}

export async function getTimeToFirstAction(organizationId: string) {
  const db = getServiceClient();
  const { data, error } = await db
    .from("recovery_cases")
    .select("opened_at, first_attempt_at, reached_at, recovered_at")
    .eq("organization_id", organizationId)
    .not("first_attempt_at", "is", null);
  if (error) throw new Error(error.message);
  const minutesTo = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 60_000;
  const toFirstAttempt = (data ?? []).map((r) => minutesTo(r.opened_at, r.first_attempt_at!));
  const toReached = (data ?? [])
    .filter((r) => r.reached_at)
    .map((r) => minutesTo(r.first_attempt_at!, r.reached_at!));
  const toRecovered = (data ?? [])
    .filter((r) => r.recovered_at)
    .map((r) => minutesTo(r.reached_at ?? r.first_attempt_at!, r.recovered_at!));
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  return {
    avgMinutesToFirstAttempt: avg(toFirstAttempt),
    avgMinutesToReached: avg(toReached),
    avgMinutesToRecovered: avg(toRecovered),
  };
}

export async function getAssessmentOverturnRate(organizationId: string) {
  const db = getServiceClient();
  const { count: total } = await db
    .from("call_assessments")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId);
  const { count: overturned } = await db
    .from("call_assessments")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .eq("assessor_kind", "human")
    .not("corrected_at", "is", null);
  return { total: total ?? 0, overturned: overturned ?? 0, rate: total ? (overturned ?? 0) / total : 0 };
}

export async function getFailureCodeFrequency(organizationId: string) {
  const db = getServiceClient();
  const { data, error } = await db
    .from("call_assessments")
    .select("primary_failure_code")
    .eq("organization_id", organizationId)
    .eq("is_current", true)
    .not("primary_failure_code", "is", null);
  if (error) throw new Error(error.message);
  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    if (!row.primary_failure_code) continue;
    counts[row.primary_failure_code] = (counts[row.primary_failure_code] ?? 0) + 1;
  }
  return Object.entries(counts)
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getRevenueAtRisk(organizationId: string) {
  const db = getServiceClient();
  const { data: cases, error } = await db
    .from("recovery_cases")
    .select("call_id, recovery_state")
    .eq("organization_id", organizationId)
    .neq("recovery_state", "recovered")
    .neq("recovery_state", "unrecoverable");
  if (error) throw new Error(error.message);

  const { data: org } = await db.from("organizations").select("vertical").eq("id", organizationId).single();
  const avgTicketByVertical: Record<string, number> = { hvac: 480, dental: 320, auto_repair: 610, plumbing: 275 };
  const avgTicket = avgTicketByVertical[org?.vertical ?? "hvac"] ?? 400;

  return { openCases: cases?.length ?? 0, estimatedValueAtRisk: (cases?.length ?? 0) * avgTicket };
}

export async function getConfirmedRecoveredValue(organizationId: string) {
  const db = getServiceClient();
  const { data, error } = await db
    .from("commercial_outcomes")
    .select("amount, value_basis")
    .eq("organization_id", organizationId)
    .in("commercial_outcome", ["booked", "revenue_won"]);
  if (error) throw new Error(error.message);
  const confirmed = (data ?? []).filter((r) => r.value_basis === "human_confirmed" || r.value_basis === "provider_extracted");
  const total = confirmed.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  return { total, count: confirmed.length };
}

export async function getBriefingCandidateCases(organizationId: string, cutoff: Date) {
  const db = getServiceClient();
  const { data, error } = await db
    .from("recovery_cases")
    .select("id, priority, due_at, recovery_state, call_id, calls(transcript_text, from_e164, started_at)")
    .eq("organization_id", organizationId)
    .in("recovery_state", ["unassigned", "assigned"])
    .lte("opened_at", cutoff.toISOString())
    .order("priority", { ascending: true })
    .order("due_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}
