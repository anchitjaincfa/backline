import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AutopilotTeaser() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <Card className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <Badge tone="neutral" className="mb-3">
            Roadmap · not yet available
          </Badge>
          <h3 className="text-xl font-semibold text-[var(--fg)]">Autopilot</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">
            The idea: let Backline automatically call, text, or email a missed caller back on its own, instead of
            just handing a human a prioritized case. There is no outbound automation in this build today — every
            recovery attempt is made by a person. Autopilot is a disabled future capability we&apos;re being upfront
            about, not a toggle you can switch on.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 rounded-lg border border-[var(--border)] px-4 py-3">
          <span className="text-sm font-medium text-[var(--muted)]">Autopilot</span>
          <Button size="sm" variant="secondary" disabled>
            Coming soon
          </Button>
        </div>
      </Card>
    </section>
  );
}
