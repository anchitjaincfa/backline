import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VAPI_SAMPLE_EVENTS } from "@/lib/fixtures/vapi-sample-events";
import { RETELL_SAMPLE_EVENTS } from "@/lib/fixtures/retell-sample-events";
import { injectFixtureAction } from "@/app/demo/settings/actions";

interface FixtureSummary {
  id: string;
  label: string;
  description: string;
}

export function PipelineTestPanel({
  injectedCallId,
  injectedProvider,
}: {
  injectedCallId?: string;
  injectedProvider?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Test the pipeline</CardTitle>
      </CardHeader>
      <p className="mb-3 text-sm text-[var(--muted)]">
        Injects a fixed, realistic sample payload through the same normalize → ingest path a real provider webhook
        uses — recorded with <code>authentication_status = &quot;fixture&quot;</code> in the audit trail, never a
        raw payload you type in.
      </p>

      {injectedCallId && (
        <div className="mb-4 rounded-md border border-recovered-500/30 bg-recovered-100 p-3 text-sm text-recovered-500">
          Injected a {injectedProvider ?? ""} fixture —{" "}
          <a className="font-medium underline" href={`/demo/calls/${injectedCallId}`}>
            view call {injectedCallId.slice(0, 8)}…
          </a>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <FixtureGroup provider="vapi" label="Vapi" fixtures={VAPI_SAMPLE_EVENTS} />
        <FixtureGroup provider="retell" label="Retell" fixtures={RETELL_SAMPLE_EVENTS} />
      </div>
    </Card>
  );
}

function FixtureGroup({
  provider,
  label,
  fixtures,
}: {
  provider: "vapi" | "retell";
  label: string;
  fixtures: FixtureSummary[];
}) {
  return (
    <div>
      <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        {label} <Badge tone="neutral">{fixtures.length} fixtures</Badge>
      </h4>
      <div className="space-y-2">
        {fixtures.map((fixture) => (
          <form
            key={fixture.id}
            action={injectFixtureAction}
            className="flex items-center gap-2 rounded-md border border-[var(--border)] p-2"
          >
            <input type="hidden" name="provider" value={provider} />
            <input type="hidden" name="fixtureId" value={fixture.id} />
            <div className="flex-1">
              <p className="text-sm font-medium">{fixture.label}</p>
              <p className="text-xs text-[var(--muted)]">{fixture.description}</p>
            </div>
            <Button type="submit" size="sm" variant="secondary">
              Inject
            </Button>
          </form>
        ))}
      </div>
    </div>
  );
}
