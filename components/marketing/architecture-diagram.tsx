const NODES = [
  { title: "Provider webhook", detail: "Vapi / Retell POST call events" },
  { title: "Signature verification", detail: "HMAC / bearer check per provider" },
  { title: "Normalize", detail: "Provider payload → shared call shape" },
  { title: "Score + evidence", detail: "4-dimension outcome model" },
  { title: "Recovery case", detail: "Priority, channel, assignee" },
  { title: "SLA timer", detail: "Due time from SLA policy" },
  { title: "Morning briefing", detail: "Rendered + sent via Resend" },
];

function Node({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex w-40 shrink-0 flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 text-center">
      <span className="text-sm font-semibold text-[var(--fg)]">{title}</span>
      <span className="mt-1 text-xs text-[var(--muted)]">{detail}</span>
    </div>
  );
}

export function ArchitectureDiagram() {
  return (
    <>
      <div className="flex flex-col items-center gap-2 sm:hidden">
        {NODES.map((node, i) => (
          <div key={node.title} className="flex flex-col items-center">
            <Node title={node.title} detail={node.detail} />
            {i < NODES.length - 1 ? (
              <span className="py-1 text-[var(--muted)]" aria-hidden>
                ↓
              </span>
            ) : null}
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto sm:block">
        <div className="flex w-max items-center gap-2 py-1">
          {NODES.map((node, i) => (
            <div key={node.title} className="flex items-center gap-2">
              <Node title={node.title} detail={node.detail} />
              {i < NODES.length - 1 ? (
                <span className="text-[var(--muted)]" aria-hidden>
                  →
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
