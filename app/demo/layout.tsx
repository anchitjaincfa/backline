import Link from "next/link";
import { getCurrentOrganizationId } from "@/lib/session/current-org";
import { getServiceClient } from "@/lib/supabase/service-client";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import type { Organization } from "@/lib/types";

/**
 * Shared shell for every /demo/* page (inbox here, plus analytics/briefing/settings built by
 * other agents — they nest inside this layout automatically). Rendering of {children} is
 * gated only on there being a valid demo session, never on anything inbox/call-specific.
 */
export default async function DemoLayout({ children }: { children: React.ReactNode }) {
  const organizationId = await getCurrentOrganizationId();

  if (!organizationId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 text-[var(--fg)]">
        <div className="card max-w-sm p-6 text-center">
          <h1 className="text-lg font-semibold">Your demo session isn&apos;t set up yet</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            We couldn&apos;t find an active demo session. Head back to the homepage to start a new one.
          </p>
          <Link href="/" className="mt-4 inline-block text-sm font-medium text-signal-600 underline">
            Go to homepage
          </Link>
        </div>
      </div>
    );
  }

  const db = getServiceClient();
  const { data: organization } = await db.from("organizations").select("*").eq("id", organizationId).maybeSingle();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] lg:flex">
      <DashboardNav organization={(organization as Organization) ?? null} />
      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}