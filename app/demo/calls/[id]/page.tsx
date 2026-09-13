import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentOrganizationId } from "@/lib/session/current-org";
import { getCallDetail, getCurrentActor } from "@/app/demo/queries";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { CallOutcomeBadge, FailureAssessmentBadge } from "@/components/dashboard/status-badges";
import { TranscriptViewer } from "@/components/dashboard/transcript-viewer";
import { ActivityTimeline } from "@/components/dashboard/activity-timeline";
import { CasePanel } from "@/components/dashboard/case-panel";
import { maskCaller, formatRelativeTime } from "@/components/dashboard/format";

export default async function CallDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const organizationId = await getCurrentOrganizationId();

  if (!organizationId) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <p className="text-sm text-[var(--muted)]">
          Your demo session isn&apos;t set up yet.{" "}
          <Link href="/" className="underline">
            Visit the homepage
          </Link>
          .
        </p>
      </Card>
    );
  }

  const detail = await getCallDetail(organizationId, id);
  if (!detail) notFound();

  const { call, assessment, recoveryCase, commercialOutcome, activity, members, contactDisplayName } = detail;
  const actor = await getCurrentActor(organizationId);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link href="/demo/inbox" className="text-xs text-[var(--muted)] hover:underline">
          ← Back to inbox
        </Link>
        <h1 className="mt-2 text-xl font-semibold">{maskCaller(call.direction, call.from_e164, call.to_e164, contactDisplayName)}</h1>
        <p className="text-sm text-[var(--muted)]">
          {formatRelativeTime(call.started_at)} · {call.direction} ·{" "}
          {call.duration_ms ? `${Math.round(call.duration_ms / 1000)}s` : "duration unknown"}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Transcript</CardTitle>
              <div className="flex flex-wrap gap-1.5">
                <CallOutcomeBadge outcome={assessment?.call_outcome ?? "unknown"} />
                <FailureAssessmentBadge assessment={assessment?.failure_assessment ?? "unknown"} />
              </div>
            </CardHeader>
            <TranscriptViewer segments={call.transcript_segments} text={call.transcript_text} />
          </Card>

          {assessment && (
            <Card>
              <CardHeader>
                <CardTitle>Assessment evidence</CardTitle>
                <span className="text-xs text-[var(--muted)]">
                  {assessment.assessor_kind} · {(assessment.failure_confidence * 100).toFixed(0)}% confidence
                </span>
              </CardHeader>
              {assessment.evidence.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">No evidence recorded for this assessment.</p>
              ) : (
                <ul className="space-y-3">
                  {assessment.evidence.map((item, i) => (
                    <li key={i} className="rounded-lg border border-[var(--border)] p-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{item.code}</span>
                        <span className="text-xs text-[var(--muted)]">{(item.confidence * 100).toFixed(0)}% confidence</span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {item.attributable_to.replace(/_/g, " ")} · {item.evidence_type.replace(/_/g, " ")}
                      </p>
                      {item.excerpt && <p className="mt-2 italic text-[var(--fg)]">&ldquo;{item.excerpt}&rdquo;</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Recording consent</CardTitle>
            </CardHeader>
            <p className="text-sm">
              Status: <span className="font-medium">{call.recording_consent_status.replace(/_/g, " ")}</span>
              {call.recording_consent_method ? ` · ${call.recording_consent_method.replace(/_/g, " ")}` : ""}
            </p>
          </Card>

          {commercialOutcome && (
            <Card>
              <CardHeader>
                <CardTitle>Commercial outcome</CardTitle>
              </CardHeader>
              <p className="text-sm">
                {commercialOutcome.commercial_outcome.replace(/_/g, " ")}
                {commercialOutcome.amount != null ? ` — ${commercialOutcome.currency} ${commercialOutcome.amount.toLocaleString()}` : ""}
              </p>
              <p className="text-xs text-[var(--muted)]">Basis: {commercialOutcome.value_basis.replace(/_/g, " ")}</p>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {recoveryCase ? (
            <>
              <CasePanel recoveryCase={recoveryCase} members={members} callId={call.id} actorName={actor?.name ?? null} />
              <Card>
                <CardHeader>
                  <CardTitle>Activity</CardTitle>
                </CardHeader>
                <ActivityTimeline events={activity} />
              </Card>
            </>
          ) : (
            <Card>
              <p className="text-sm text-[var(--muted)]">No recovery case was opened for this call.</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}