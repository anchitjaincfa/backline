import type { Metadata } from "next";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { PricingTable } from "@/components/marketing/pricing-table";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Illustrative Backline pricing: a base fee per connected phone number, plus a small fee only on calls a human actually recovers.",
};

export default function PricingPage() {
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">Pricing</h1>
          <p className="mt-3 text-[var(--muted)]">
            Backline has no live customers yet, so treat every number on this page as illustrative — a starting
            point we expect to shape with early design partners, not a rate card.
          </p>
        </div>
        <div className="mt-10">
          <PricingTable />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
