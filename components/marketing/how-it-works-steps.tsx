import { Card } from "@/components/ui/card";

interface Step {
  title: string;
  summary: string;
  detail: string;
}

const STEPS: Step[] = [
  {
    title: "Ingest",
    summary: "Every call event from your AI phone system lands on a real, signature-verified webhook.",
    detail:
      "Vapi and Retell each POST call-lifecycle events to a per-connection webhook URL. Backline verifies the provider's signature before touching the payload, then normalizes it into a provider-agnostic call record — merging multiple events per call idempotently, so a retried webhook never double-counts.",
  },
  {
    title: "Score, with evidence",
    summary: "Every call is scored across four independent dimensions, not one good/bad label.",
    detail:
      "Call outcome, failure assessment, recovery-workflow state, and commercial outcome are tracked separately. A failure verdict always ships with evidence — the transcript span, tool event, or timing signal it's based on — so a human can check the engine's work instead of trusting a black box.",
  },
  {
    title: "Open a recovery case + SLA",
    summary: "When the bot likely failed, Backline opens a case with a countdown, not just a flag.",
    detail:
      "A recovery case gets a priority, a recommended channel (call, SMS, email), and a due time from your SLA policy. It moves through unassigned → assigned → attempted → reached → recovered/unrecoverable, with every transition written to an append-only activity ledger.",
  },
  {
    title: "Morning briefing",
    summary: "A real email, not a dashboard nobody opens, lands with exactly what needs a callback today.",
    detail:
      "Backline renders and sends an actual briefing email (via Resend) summarizing overnight and open recovery cases, ranked by priority and revenue at risk — so a human closes the loop before the caller tries a competitor.",
  },
];

export function HowItWorksSteps({ detailed = false }: { detailed?: boolean }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((step, i) => (
        <Card key={step.title} className="flex flex-col">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-white dark:bg-signal-500 dark:text-ink-950">
              {i + 1}
            </span>
            <h3 className="text-sm font-semibold text-[var(--fg)]">{step.title}</h3>
          </div>
          <p className="text-sm text-[var(--muted)]">{step.summary}</p>
          {detailed ? <p className="mt-3 text-sm text-[var(--muted)]">{step.detail}</p> : null}
        </Card>
      ))}
    </ol>
  );
}
