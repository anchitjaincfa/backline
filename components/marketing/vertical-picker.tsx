import { Card } from "@/components/ui/card";
import { VERTICALS, VERTICAL_LABELS, VERTICAL_AVG_TICKET } from "@/lib/config/verticals";

export function VerticalPicker() {
  return (
    <section id="verticals" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">
          See it on a real recovery case
        </h2>
        <p className="mt-3 text-[var(--muted)]">
          Pick a business type to open a live, isolated demo — seeded call history, a scored recovery queue, and a
          real morning-briefing preview. No signup, no shared data with anyone else&apos;s session.
        </p>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {VERTICALS.map((vertical) => (
          <a key={vertical} href={`/demo?vertical=${vertical}`} className="group block">
            <Card className="h-full transition-colors group-hover:border-signal-500">
              <h3 className="text-base font-semibold text-[var(--fg)]">{VERTICAL_LABELS[vertical]}</h3>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Avg ticket ~${VERTICAL_AVG_TICKET[vertical].toLocaleString()}
              </p>
              <span className="mt-4 inline-block text-sm font-medium text-signal-600 dark:text-signal-500">
                Open live demo →
              </span>
            </Card>
          </a>
        ))}
      </div>
    </section>
  );
}
