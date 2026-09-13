import Link from "next/link";
import { getCurrentOrganizationId } from "@/lib/session/current-org";
import { getInboxCalls } from "@/app/demo/queries";
import { InboxTable } from "@/components/dashboard/inbox-table";
import { Card } from "@/components/ui/card";

export default async function InboxPage() {
  const organizationId = await getCurrentOrganizationId();

  if (!organizationId) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <p className="text-sm text-[var(--muted)]">
          Your demo session isn&apos;t set up yet.{" "}
          <Link href="/" className="underline">
            Visit the homepage
          </Link>
          .
        </p>
      </Card>
    );
  }

  const rows = await getInboxCalls(organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Inbox</h1>
        <p className="text-sm text-[var(--muted)]">Every call Backline has scored, most recent first.</p>
      </div>
      <InboxTable rows={rows} />
    </div>
  );
}