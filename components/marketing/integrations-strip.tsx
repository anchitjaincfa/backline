const PROVIDERS = ["Vapi", "Retell", "Bland", "Synthflow"];

export function IntegrationsStrip() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-center text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Built to work with</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
        {PROVIDERS.map((name) => (
          <span key={name} className="text-lg font-semibold text-[var(--muted)] opacity-80">
            {name}
          </span>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-[var(--muted)]">
        Backline reads real, documented webhook payloads from these AI phone platforms. It is not affiliated with,
        endorsed by, or partnered with any of them.
      </p>
    </section>
  );
}
