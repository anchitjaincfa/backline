import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { addSuppressionAction, recordConsentAction } from "@/app/demo/settings/actions";

export interface ContactOption {
  id: string;
  label: string;
}

export interface ConsentEventRow {
  id: string;
  contactLabel: string;
  channel: string;
  purpose: string;
  action: string;
  source: string;
  created_at: string;
}

export interface SuppressionRow {
  id: string;
  contactLabel: string;
  channel: string;
  reason: string;
  starts_at: string;
  ends_at: string | null;
}

export function CompliancePanel({
  consentEvents,
  suppressions,
  contacts,
}: {
  consentEvents: ConsentEventRow[];
  suppressions: SuppressionRow[];
  contacts: ContactOption[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Consent &amp; compliance</CardTitle>
      </CardHeader>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h4 className="mb-2 text-sm font-semibold">Consent events</h4>
          <div className="max-h-64 space-y-1 overflow-y-auto text-sm">
            {consentEvents.length === 0 && <p className="text-[var(--muted)]">None recorded yet.</p>}
            {consentEvents.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 border-b border-[var(--border)] py-1.5 last:border-0"
              >
                <span className="truncate">{c.contactLabel}</span>
                <span className="shrink-0 text-[var(--muted)]">
                  {c.channel}/{c.purpose}
                </span>
                <ActionBadge action={c.action} />
              </div>
            ))}
          </div>
          <form action={recordConsentAction} className="mt-3 space-y-2 text-xs">
            <ContactSelect contacts={contacts} />
            <div className="flex flex-wrap gap-2">
              <select
                name="channel"
                required
                defaultValue="sms"
                className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5"
              >
                <option value="sms">sms</option>
                <option value="human_callback">human_callback</option>
                <option value="ai_voice_callback">ai_voice_callback</option>
              </select>
              <select
                name="purpose"
                required
                defaultValue="recovery"
                className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5"
              >
                <option value="recovery">recovery</option>
                <option value="transactional">transactional</option>
                <option value="marketing">marketing</option>
              </select>
              <select
                name="action"
                required
                defaultValue="granted"
                className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5"
              >
                <option value="granted">granted</option>
                <option value="denied">denied</option>
                <option value="revoked">revoked</option>
                <option value="expired">expired</option>
              </select>
              <Button type="submit" size="sm" variant="secondary">
                Record consent
              </Button>
            </div>
          </form>
        </section>

        <section>
          <h4 className="mb-2 text-sm font-semibold">Suppressions</h4>
          <div className="max-h-64 space-y-1 overflow-y-auto text-sm">
            {suppressions.length === 0 && <p className="text-[var(--muted)]">None active.</p>}
            {suppressions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 border-b border-[var(--border)] py-1.5 last:border-0"
              >
                <span className="truncate">{s.contactLabel}</span>
                <span className="shrink-0 text-[var(--muted)]">{s.channel}</span>
                <Badge tone={s.ends_at ? "neutral" : "lost"}>{s.ends_at ? "expired" : s.reason}</Badge>
              </div>
            ))}
          </div>
          <form action={addSuppressionAction} className="mt-3 space-y-2 text-xs">
            <ContactSelect contacts={contacts} />
            <div className="flex flex-wrap gap-2">
              <select
                name="channel"
                required
                defaultValue="all"
                className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5"
              >
                <option value="all">all</option>
                <option value="sms">sms</option>
                <option value="human_callback">human_callback</option>
                <option value="ai_voice_callback">ai_voice_callback</option>
              </select>
              <select
                name="reason"
                required
                defaultValue="manual"
                className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5"
              >
                <option value="opt_out">opt_out</option>
                <option value="do_not_call">do_not_call</option>
                <option value="complaint">complaint</option>
                <option value="legal_hold">legal_hold</option>
                <option value="invalid_number">invalid_number</option>
                <option value="manual">manual</option>
              </select>
              <Button type="submit" size="sm" variant="secondary">
                Add suppression
              </Button>
            </div>
          </form>
        </section>
      </div>
    </Card>
  );
}

function ContactSelect({ contacts }: { contacts: ContactOption[] }) {
  return (
    <select
      name="contactId"
      required
      defaultValue=""
      className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5"
    >
      <option value="" disabled>
        Select a contact…
      </option>
      {contacts.map((c) => (
        <option key={c.id} value={c.id}>
          {c.label}
        </option>
      ))}
    </select>
  );
}

function ActionBadge({ action }: { action: string }) {
  const tone: "recovered" | "lost" | "neutral" =
    action === "granted" ? "recovered" : action === "denied" || action === "revoked" ? "lost" : "neutral";
  return <Badge tone={tone}>{action}</Badge>;
}
