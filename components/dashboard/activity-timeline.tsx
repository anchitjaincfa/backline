import type { ActivityEvent } from "@/lib/types";
import { formatRelativeTime } from "@/components/dashboard/format";

const ACTION_LABELS: Record<string, string> = {
  created: "Case created",
  assigned: "Assigned",
  unassigned: "Unassigned",
  status_changed: "Status changed",
  note: "Note added",
  call_attempt: "Call attempt logged",
  sms_attempt: "SMS attempt logged",
  email: "Email sent",
  quote_sent: "Quote sent",
  appointment_booked: "Appointment booked",
  closed: "Closed",
  reopened: "Reopened",
  rescored: "Assessment rescored",
};

/** Simple chronological timeline of activity_events for a recovery case. */
export function ActivityTimeline({ events }: { events: ActivityEvent[] }) {
  if (!events.length) {
    return <p className="text-sm text-[var(--muted)]">No activity recorded yet.</p>;
  }
  return (
    <ol className="space-y-3">
      {events.map((event) => (
        <li key={event.id} className="flex gap-3 text-sm">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-400" />
          <div>
            <p className="font-medium">
              {ACTION_LABELS[event.action] ?? event.action}
              {event.from_state && event.to_state ? ` — ${event.from_state} → ${event.to_state}` : null}
            </p>
            {event.note && <p className="text-xs text-[var(--muted)]">{event.note}</p>}
            <p className="text-xs text-[var(--muted)]">
              {formatRelativeTime(event.created_at)} · {event.actor_type}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}