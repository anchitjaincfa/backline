import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { rotateProviderSecretAction } from "@/app/demo/settings/actions";

export interface ConnectionRow {
  id: string;
  provider: string;
  public_connection_id: string;
  auth_scheme: string;
  external_workspace_id: string | null;
  status: "configured" | "placeholder_undecryptable" | "not_configured";
  webhookUrl: string;
}

export function ProviderConnectionsPanel({ connections }: { connections: ConnectionRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Provider connections</CardTitle>
      </CardHeader>
      <div className="space-y-4">
        {connections.length === 0 && (
          <p className="text-sm text-[var(--muted)]">No provider connections for this organization yet.</p>
        )}
        {connections.map((conn) => (
          <div key={conn.id} className="rounded-lg border border-[var(--border)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="neutral" className="uppercase">
                  {conn.provider}
                </Badge>
                <span className="text-sm text-[var(--muted)]">{conn.auth_scheme}</span>
              </div>
              <StatusBadge status={conn.status} />
            </div>

            <dl className="mt-3 grid gap-1 text-sm">
              <div className="flex gap-2">
                <dt className="w-36 shrink-0 text-[var(--muted)]">Connection id</dt>
                <dd className="font-mono">{maskId(conn.public_connection_id)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-36 shrink-0 text-[var(--muted)]">Webhook URL</dt>
                <dd className="break-all font-mono">{conn.webhookUrl}</dd>
              </div>
              {conn.external_workspace_id && (
                <div className="flex gap-2">
                  <dt className="w-36 shrink-0 text-[var(--muted)]">Workspace</dt>
                  <dd>{conn.external_workspace_id}</dd>
                </div>
              )}
            </dl>

            {conn.status === "placeholder_undecryptable" && (
              <p className="mt-2 text-xs text-signal-600">
                This connection was seeded with a placeholder secret that cannot be decrypted with the currently
                configured encryption key — that is expected for demo/template data, and it proves signature
                verification is genuinely enforced (a real Vapi/Retell webhook is rejected, not silently accepted).
                Rotate the secret below to make this connection live.
              </p>
            )}
            {conn.status === "not_configured" && (
              <p className="mt-2 text-xs text-[var(--muted)]">No secret has been set on this connection yet.</p>
            )}

            <form action={rotateProviderSecretAction} className="mt-3 flex flex-wrap items-end gap-2">
              <input type="hidden" name="connectionId" value={conn.id} />
              <label className="min-w-[200px] flex-1 text-xs text-[var(--muted)]">
                Rotate / set webhook secret
                <input
                  type="text"
                  name="newSecret"
                  required
                  placeholder="paste the real Vapi/Retell secret"
                  className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 text-sm text-[var(--fg)]"
                />
              </label>
              <Button type="submit" variant="secondary" size="sm">
                Rotate secret
              </Button>
            </form>
          </div>
        ))}
      </div>
    </Card>
  );
}

function maskId(id: string): string {
  return id.length <= 12 ? id : `${id.slice(0, 8)}…${id.slice(-4)}`;
}

function StatusBadge({ status }: { status: ConnectionRow["status"] }) {
  if (status === "configured") return <Badge tone="recovered">configured</Badge>;
  if (status === "placeholder_undecryptable") return <Badge tone="signal">placeholder secret</Badge>;
  return <Badge tone="lost">not configured</Badge>;
}
