import { Card } from "@/components/ui/card";

const STATS = [
  {
    value: "~89%",
    label: "YoY growth in small-business AI receptionist adoption",
  },
  {
    value: "~85%",
    label: "of callers who don't get what they need from the bot never call back",
  },
];

export function ProblemStats() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">
          AI receptionists are booking more calls than ever. They&apos;re also losing more of them silently.
        </h2>
        <p className="mt-3 text-[var(--muted)]">
          Industry context, not Backline&apos;s own data — cited here to explain why a safety net behind the bot
          matters.
        </p>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {STATS.map((stat) => (
          <Card key={stat.label}>
            <div className="text-4xl font-semibold text-signal-500">{stat.value}</div>
            <p className="mt-2 text-sm text-[var(--muted)]">{stat.label}</p>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-xs text-[var(--muted)]">
        Source: industry research cited in coverage of AI phone receptionists (IdeaBrowser, September 2026). General
        market context, not a measurement of any specific AI provider or of Backline&apos;s own customer base.
      </p>
    </section>
  );
}
