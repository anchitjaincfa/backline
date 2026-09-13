import { getCurrentOrganizationId } from "@/lib/session/current-org";
import {
  getCallVolumeByDate,
  getRecoveryFunnel,
  getTimeToFirstAction,
  getAssessmentOverturnRate,
  getFailureCodeFrequency,
  getRevenueAtRisk,
  getConfirmedRecoveredValue,
} from "@/lib/repositories/analytics";
import { Card, CardTitle } from "@/components/ui/card";
import { CallVolumeChart } from "@/components/analytics/call-volume-chart";
import { RecoveryFunnelChart, type FunnelStage, type FunnelStageKey } from "@/components/analytics/recovery-funnel-chart";
import { TimeToActionCard } from "@/components/analytics/time-to-action-card";
import { OverturnRateCard } from "@/components/analytics/overturn-rate-card";
import { FailureCodeChart } from "@/components/analytics/failure-code-chart";
import { RevenueAtRiskCard } from "@/components/analytics/revenue-at-risk-card";

export const metadata = { title: "Analytics" };

const FUNNEL_ORDER: { stage: FunnelStageKey; label: string }[] = [
  { stage: "unassigned", label: "Unassigned" },
  { stage: "assigned", label: "Assigned" },
  { stage: "attempted", label: "Attempted" },
  { stage: "reached", label: "Reached" },
  { stage: "recovered", label: "Recovered" },
  { stage: "unrecoverable", label: "Unrecoverable" },
];

export default async function AnalyticsPage() {
  const organizationId = await getCurrentOrganizationId();
  if (!organizationId) {
    return (
      <main className="mx-auto max-w-5xl p-6">
        <Card>
          <CardTitle>No active demo session</CardTitle>
          <p className="mt-2 text-sm text-[var(--muted)]">Reload the page to start a fresh demo session.</p>
        </Card>
      </main>
    );
  }

  const [callVolume, funnel, timeToAction, overturn, failureCodes, revenueAtRisk, confirmedRecovered] = await Promise.all([
    getCallVolumeByDate(organizationId),
    getRecoveryFunnel(organizationId),
    getTimeToFirstAction(organizationId),
    getAssessmentOverturnRate(organizationId),
    getFailureCodeFrequency(organizationId),
    getRevenueAtRisk(organizationId),
    getConfirmedRecoveredValue(organizationId),
  ]);

  const callVolumeSeries = Object.entries(callVolume)
    .map(([date, calls]) => ({ date, calls }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const funnelStages: FunnelStage[] = FUNNEL_ORDER.map(({ stage, label }) => ({
    stage,
    label,
    count: funnel[stage] ?? 0,
  }));

  const avgTicket = revenueAtRisk.openCases > 0 ? Math.round(revenueAtRisk.estimatedValueAtRisk / revenueAtRisk.openCases) : null;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--fg)]">Analytics</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          How calls are failing, how fast humans are recovering them, and what it&apos;s worth.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Call volume (last 14 days)</CardTitle>
          <div className="mt-3">
            <CallVolumeChart data={callVolumeSeries} />
          </div>
        </Card>

        <Card>
          <CardTitle>Recovery funnel</CardTitle>
          <div className="mt-3">
            <RecoveryFunnelChart data={funnelStages} />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <TimeToActionCard
          avgMinutesToFirstAttempt={timeToAction.avgMinutesToFirstAttempt}
          avgMinutesToReached={timeToAction.avgMinutesToReached}
          avgMinutesToRecovered={timeToAction.avgMinutesToRecovered}
        />
        <OverturnRateCard total={overturn.total} overturned={overturn.overturned} rate={overturn.rate} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Top failure codes</CardTitle>
          <div className="mt-3">
            <FailureCodeChart data={failureCodes} />
          </div>
        </Card>

        <RevenueAtRiskCard
          openCases={revenueAtRisk.openCases}
          estimatedValueAtRisk={revenueAtRisk.estimatedValueAtRisk}
          avgTicket={avgTicket}
          confirmedTotal={confirmedRecovered.total}
          confirmedCount={confirmedRecovered.count}
        />
      </div>
    </main>
  );
}
