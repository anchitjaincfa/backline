import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VERTICALS, VERTICAL_LABELS, VERTICAL_AVG_TICKET } from "@/lib/config/verticals";

const BASE_FEE_PER_NUMBER = 99;
const RECOVERED_CASE_FEE = 25;
const EXAMPLE_CASES_OPENED = 40;
const EXAMPLE_CASES_RECOVERED = 12;

function formatCurrency(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export function PricingTable() {
  const exampleTotal = BASE_FEE_PER_NUMBER + EXAMPLE_CASES_RECOVERED * RECOVERED_CASE_FEE;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <Badge tone="neutral" className="mb-3">
          Illustrative pricing
        </Badge>
        <h2 className="text-2xl font-semibold text-[var(--fg)]">One model, two real units</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          No seat limits, no per-user tiers. You pay for the phone numbers Backline is watching, and a small fee
          only on the calls it actually helps you win back.
        </p>
        <dl className="mt-6 space-y-4">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div>
              <dt className="font-medium text-[var(--fg)]">Base platform fee</dt>
              <dd className="text-sm text-[var(--muted)]">
                Per connected phone number, per month. Covers ingestion, 4-dimension scoring, SLA tracking, and the
                daily morning briefing.
              </dd>
            </div>
            <span className="shrink-0 text-lg font-semibold text-[var(--fg)]">
              {formatCurrency(BASE_FEE_PER_NUMBER)}
            </span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <dt className="font-medium text-[var(--fg)]">Recovered-case fee</dt>
              <dd className="text-sm text-[var(--muted)]">
                Charged only when a recovery case is closed as &ldquo;recovered&rdquo; — a human actually won the
                booking back. Nothing is charged for cases that stay unrecoverable.
              </dd>
            </div>
            <span className="shrink-0 text-lg font-semibold text-[var(--fg)]">
              {formatCurrency(RECOVERED_CASE_FEE)}
            </span>
          </div>
        </dl>
      </Card>
      <div className="rounded-[var(--radius-card)] border border-ink-700 bg-ink-900 p-5 text-white">
        <p className="text-sm text-ink-300">Worked example — one phone number</p>
        <p className="mt-2 text-sm text-ink-200">
          {EXAMPLE_CASES_OPENED} recovery cases opened in a month, {EXAMPLE_CASES_RECOVERED} closed as recovered.
        </p>
        <div className="mt-4 space-y-1 text-sm text-ink-200">
          <div className="flex justify-between gap-3">
            <span>Base fee</span>
            <span>{formatCurrency(BASE_FEE_PER_NUMBER)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>
              {EXAMPLE_CASES_RECOVERED} recovered × {formatCurrency(RECOVERED_CASE_FEE)}
            </span>
            <span>{formatCurrency(EXAMPLE_CASES_RECOVERED * RECOVERED_CASE_FEE)}</span>
          </div>
          <div className="mt-2 flex justify-between gap-3 border-t border-ink-700 pt-2 text-base font-semibold text-signal-500">
            <span>Estimated monthly total</span>
            <span>{formatCurrency(exampleTotal)}</span>
          </div>
        </div>
        <p className="mt-5 text-xs text-ink-300">
          Against a single recovered booking at typical ticket sizes, that fee is usually a small fraction of the
          revenue it helped save.
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-ink-300">
          {VERTICALS.map((v) => (
            <li key={v} className="flex justify-between gap-2">
              <span>{VERTICAL_LABELS[v]}</span>
              <span>~{formatCurrency(VERTICAL_AVG_TICKET[v])}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
