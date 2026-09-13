"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { VERTICAL_LABELS } from "@/lib/config/verticals";
import type { Organization } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/demo/inbox", label: "Inbox" },
  { href: "/demo/analytics", label: "Analytics" },
  { href: "/demo/briefing", label: "Briefing" },
  { href: "/demo/settings", label: "Settings" },
];

/**
 * Shared shell nav for every /demo/* page (inbox, and the analytics/briefing/settings
 * surfaces other agents build). Renders as a top bar under ~640px, a left sidebar at lg+.
 */
export function DashboardNav({ organization }: { organization: Organization | null }) {
  const pathname = usePathname();

  return (
    <aside className="border-b border-[var(--border)] bg-[var(--card)] lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between gap-3 px-4 py-4 lg:flex-col lg:items-start lg:px-6 lg:py-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--fg)]">{organization?.name ?? "Backline demo"}</p>
          <p className="text-xs text-[var(--muted)]">{organization ? VERTICAL_LABELS[organization.vertical] : "—"}</p>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-[var(--border)] px-2 py-2 lg:flex-col lg:border-t-0 lg:px-4 lg:py-0">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-ink-900 text-white dark:bg-signal-500 dark:text-ink-950"
                  : "text-[var(--muted)] hover:bg-ink-100 dark:hover:bg-ink-800"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 pb-3 pt-3 lg:px-6 lg:pb-6 lg:pt-4">
        <p className="rounded-lg bg-signal-100 px-3 py-2 text-xs text-signal-600">
          This is a live demo session — it resets after 2 hours.
        </p>
      </div>
    </aside>
  );
}