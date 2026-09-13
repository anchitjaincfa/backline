import type { TranscriptSegment } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Renders transcript_segments as a conversation view (agent left, caller right), falling
 * back to plain transcript_text when no segments were captured. */
export function TranscriptViewer({ segments, text }: { segments: TranscriptSegment[]; text: string | null }) {
  if (!segments.length) {
    if (!text) {
      return <p className="text-sm text-[var(--muted)]">No transcript available for this call.</p>;
    }
    return <p className="whitespace-pre-wrap text-sm leading-relaxed">{text}</p>;
  }

  return (
    <div className="space-y-3">
      {segments.map((segment, i) => (
        <div key={i} className={cn("flex", segment.role === "caller" ? "justify-end" : "justify-start")}>
          {segment.role === "system" ? (
            <p className="mx-auto text-center text-xs italic text-[var(--muted)]">
              {segment.text}
              {segment.event ? ` [${segment.event.replace(/_/g, " ")}]` : ""}
            </p>
          ) : (
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
                segment.role === "agent"
                  ? "bg-ink-100 text-ink-900 dark:bg-ink-800 dark:text-ink-100"
                  : "bg-ink-900 text-white dark:bg-signal-500 dark:text-ink-950"
              )}
            >
              <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-70">
                {segment.role === "agent" ? "Agent" : "Caller"}
              </p>
              <p>{segment.text}</p>
              {segment.event && <p className="mt-1 text-[10px] italic opacity-70">[{segment.event.replace(/_/g, " ")}]</p>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}