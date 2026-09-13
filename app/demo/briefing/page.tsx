import { getCurrentOrganizationId } from "@/lib/session/current-org";
import { deliverBriefing, getDeliveryHistory, getTodaysBriefingRun } from "@/lib/briefing/deliver";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BriefingActionsPanel } from "@/components/briefing/briefing-actions-panel";
import { DeliveryHistoryTable } from "@/components/briefing/delivery-history-table";

export const metadata = { title: "Morning briefing" };

export default async function BriefingPage() {
  const organizationId = await getCurrentOrganizationId();
  if (!organizationId) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <Card>
          <CardTitle>No active demo session</CardTitle>
          <p className="mt-2 text-sm text-[var(--muted)]">Reload the page to start a fresh demo session.</p>
        </Card>
      </main>
    );
  }

  // Renders + persists today's briefing_runs row so the preview below is always the exact
  // production HTML that "Send test email" / "Email me this briefing" will send.
  await deliverBriefing({ organizationId, mode: "preview" });
  const [briefingRun, history] = await Promise.all([getTodaysBriefingRun(organizationId), getDeliveryHistory(organizationId)]);

  const resendConfigured = Boolean(process.env.RESEND_API_KEY);
  const caseCount = briefingRun?.case_ids.length ?? 0;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-signal-600)]">Backline&apos;s flagship feature</div>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--fg)]">Morning briefing</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Every open, at-risk call rolled into one prioritized email — this is what a human actually acts on.
        </p>
      </div>

      {!resendConfigured && (
        <div className="rounded-lg border border-[var(--color-signal-500)]/40 bg-[var(--color-signal-100)] px-4 py-3 text-sm text-[var(--color-signal-600)]">
          Rendered through the production briefing pipeline; live delivery needs a <code>RESEND_API_KEY</code>. The preview
          below and the send buttons are fully wired — they will send real email the moment that key is configured, no
          code changes needed.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s preview</CardTitle>
          <Badge tone="neutral">
            {caseCount} case{caseCount === 1 ? "" : "s"}
          </Badge>
        </CardHeader>
        <p className="mb-3 break-words text-xs text-[var(--muted)]">Subject: {briefingRun?.subject ?? "—"}</p>
        {briefingRun ? (
          <iframe
            srcDoc={briefingRun.html_snapshot}
            sandbox=""
            title="Briefing preview"
            style={{ width: "100%", minHeight: 720, border: "1px solid var(--border)", borderRadius: 12, background: "#fff" }}
          />
        ) : (
          <p className="text-sm text-[var(--muted)]">No briefing rendered yet.</p>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Delivery</CardTitle>
        </CardHeader>
        <BriefingActionsPanel />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Delivery history</CardTitle>
        </CardHeader>
        <DeliveryHistoryTable rows={history} />
      </Card>
    </main>
  );
}
