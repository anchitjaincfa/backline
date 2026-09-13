import type { Metadata } from "next";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { HowItWorksSteps } from "@/components/marketing/how-it-works-steps";
import { ArchitectureDiagram } from "@/components/marketing/architecture-diagram";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How Backline ingests AI phone-call webhooks, scores every call with evidence, and opens recovery cases with an SLA.",
};

const REAL_ITEMS = [
  {
    title: "Webhook endpoints",
    detail:
      "Real routes implementing Vapi's and Retell's documented payload shapes and signature-verification schemes. Not wired to a live account — you'd paste your own provider's URL and signing secret into Settings to go live.",
  },
  {
    title: "Postgres schema",
    detail:
      "A real Supabase schema with idempotent multi-event merging, an append-only activity/audit ledger, a consent ledger, and tenant-integrity constraints enforced by the database itself, not just application code.",
  },
  {
    title: "Scoring engine",
    detail:
      "Produces an evidence-backed, correctable assessment across four independent dimensions — not a static label a human can't check.",
  },
  {
    title: "Email delivery",
    detail:
      "Real morning-briefing delivery via Resend, in an always-available HTML preview mode and a provider-test send mode that hits Resend's real API and persists the returned message ID.",
  },
];

const SIMULATED_ITEMS = [
  "The four demo businesses (HVAC, dental, auto repair, plumbing) and their call history are seeded fixtures, not live traffic.",
  "“Connecting” a provider in the public demo stores a config row rather than reaching a real Vapi/Retell account.",
  "Autopilot (automated outbound recovery) does not exist yet — every recovery attempt in this build is made by a person.",
];

export default function HowItWorksPage() {
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">How it works</h1>
          <p className="mt-3 text-[var(--muted)]">
            A technical walkthrough of the data path: what happens between a provider&apos;s webhook firing and a
            human getting a prioritized, evidence-backed reason to pick up the phone.
          </p>
        </div>

        <section className="mt-12">
          <h2 className="text-xl font-semibold text-[var(--fg)]">The four-step flow</h2>
          <div className="mt-6">
            <HowItWorksSteps detailed />
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-xl font-semibold text-[var(--fg)]">Architecture</h2>
          <p className="mt-2 max-w-3xl text-sm text-[var(--muted)]">
            Every arrow below is a real boundary in the codebase — a webhook route, a normalizer, a pure scoring
            function, a database write, a scheduled send.
          </p>
          <div className="mt-6">
            <ArchitectureDiagram />
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-xl font-semibold text-[var(--fg)]">What&apos;s real vs. simulated in this build</h2>
          <p className="mt-2 max-w-3xl text-sm text-[var(--muted)]">
            This is a from-scratch product build with no live customer accounts yet. Here&apos;s exactly where the
            line sits.
          </p>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <Badge tone="recovered" className="mb-3">
                Real, production-shaped code
              </Badge>
              <div className="space-y-4">
                {REAL_ITEMS.map((item) => (
                  <Card key={item.title}>
                    <h3 className="text-sm font-semibold text-[var(--fg)]">{item.title}</h3>
                    <p className="mt-2 text-sm text-[var(--muted)]">{item.detail}</p>
                  </Card>
                ))}
              </div>
            </div>
            <div>
              <Badge tone="signal" className="mb-3">
                Simulated / seeded for this demo
              </Badge>
              <Card>
                <ul className="space-y-3 text-sm text-[var(--muted)]">
                  {SIMULATED_ITEMS.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden>•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-xl font-semibold text-[var(--fg)]">For technical evaluators</h2>
          <Card className="mt-6">
            <ul className="space-y-3 text-sm text-[var(--muted)]">
              <li>
                <span className="font-medium text-[var(--fg)]">Tenant isolation.</span> All data access is
                server-only against a Supabase Postgres schema using the service-role connection — there is no
                client-side Supabase SDK usage in this app. The public demo isolates each visitor&apos;s mutable
                data in its own{" "}
                <code className="rounded bg-ink-100 px-1 py-0.5 text-xs dark:bg-ink-800">demo_session</code>{" "}
                organization via a signed, TTL&apos;d cookie, re-validated on every request.
              </li>
              <li>
                <span className="font-medium text-[var(--fg)]">Pure scoring.</span> The scoring function takes a
                call and organization and returns the same result every time — no network calls, no wall-clock
                reads inside the scoring logic itself — which is what makes it fixture-testable.
              </li>
              <li>
                <span className="font-medium text-[var(--fg)]">Adversarial review.</span> The outcome model, schema,
                tenant-integrity constraints, and isolation architecture went through five rounds of adversarial
                review before any code was written.
              </li>
            </ul>
          </Card>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
