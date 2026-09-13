"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";

function formatCurrency(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export function RevenueCalculator() {
  const [callVolume, setCallVolume] = useState(400);
  const [aiHandledPct, setAiHandledPct] = useState(60);
  const [missRate, setMissRate] = useState(20);
  const [closeRate, setCloseRate] = useState(35);
  const [avgTicket, setAvgTicket] = useState(450);

  const result = useMemo(() => {
    const aiHandledCalls = callVolume * (aiHandledPct / 100);
    const missedCalls = aiHandledCalls * (missRate / 100);
    // Industry-context assumption: ~85% of callers who don't get what they need never call back.
    const callersLostForGood = missedCalls * 0.85;
    const monthlyRevenueAtRisk = callersLostForGood * (closeRate / 100) * avgTicket;
    return { aiHandledCalls, missedCalls, callersLostForGood, monthlyRevenueAtRisk };
  }, [callVolume, aiHandledPct, missRate, closeRate, avgTicket]);

  const fields = [
    {
      key: "callVolume",
      label: "Monthly inbound calls",
      value: callVolume,
      onChange: setCallVolume,
      min: 20,
      max: 5000,
      step: 10,
      format: (v: number) => v.toLocaleString(),
    },
    {
      key: "aiHandledPct",
      label: "% handled by the AI receptionist alone",
      value: aiHandledPct,
      onChange: setAiHandledPct,
      min: 0,
      max: 100,
      step: 5,
      format: (v: number) => `${v}%`,
    },
    {
      key: "missRate",
      label: "Estimated AI miss rate (assumption — adjust to your experience)",
      value: missRate,
      onChange: setMissRate,
      min: 0,
      max: 60,
      step: 1,
      format: (v: number) => `${v}%`,
    },
    {
      key: "closeRate",
      label: "Close rate when a human follows up",
      value: closeRate,
      onChange: setCloseRate,
      min: 0,
      max: 100,
      step: 5,
      format: (v: number) => `${v}%`,
    },
    {
      key: "avgTicket",
      label: "Average ticket size",
      value: avgTicket,
      onChange: setAvgTicket,
      min: 50,
      max: 5000,
      step: 25,
      format: (v: number) => formatCurrency(v),
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">
          Revenue left on the table
        </h2>
        <p className="mt-3 text-[var(--muted)]">
          A rough, transparent estimate — not a Backline measurement of your business. Every assumption below is
          visible and yours to change.
        </p>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <div className="grid gap-5">
            {fields.map((field) => (
              <label key={field.key} className="block">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--fg)]">{field.label}</span>
                  <span className="font-medium text-[var(--muted)]">{field.format(field.value)}</span>
                </div>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={field.value}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  className="mt-2 w-full accent-signal-500"
                />
              </label>
            ))}
          </div>
        </Card>
        <div className="flex flex-col justify-between rounded-[var(--radius-card)] border border-ink-700 bg-ink-900 p-5 text-white">
          <div>
            <p className="text-sm text-ink-300">Estimated revenue at risk / month</p>
            <p className="mt-2 text-4xl font-semibold text-signal-500">{formatCurrency(result.monthlyRevenueAtRisk)}</p>
          </div>
          <dl className="mt-6 space-y-2 text-sm text-ink-200">
            <div className="flex justify-between gap-3">
              <dt>Calls handled by AI alone</dt>
              <dd>{Math.round(result.aiHandledCalls).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>× estimated miss rate</dt>
              <dd>{missRate}%</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>= missed callers</dt>
              <dd>{Math.round(result.missedCalls).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>× 85% never call back (industry context)</dt>
              <dd>{Math.round(result.callersLostForGood).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>× close rate × avg ticket</dt>
              <dd>
                {closeRate}% × {formatCurrency(avgTicket)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
