import Link from "next/link";
import { Hero } from "@/components/marketing/hero";
import { ProblemStats } from "@/components/marketing/problem-stats";
import { HowItWorksSteps } from "@/components/marketing/how-it-works-steps";
import { IntegrationsStrip } from "@/components/marketing/integrations-strip";
import { RevenueCalculator } from "@/components/marketing/revenue-calculator";
import { VerticalPicker } from "@/components/marketing/vertical-picker";
import { AutopilotTeaser } from "@/components/marketing/autopilot-teaser";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <ProblemStats />
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">
              How Backline works
            </h2>
            <p className="mt-3 text-[var(--muted)]">
              Four steps between a dropped call and a human winning it back.{" "}
              <Link
                href="/how-it-works"
                className="font-medium text-signal-600 underline-offset-4 hover:underline dark:text-signal-500"
              >
                See the full technical walkthrough →
              </Link>
            </p>
          </div>
          <div className="mt-8">
            <HowItWorksSteps />
          </div>
        </section>
        <IntegrationsStrip />
        <RevenueCalculator />
        <VerticalPicker />
        <AutopilotTeaser />
      </main>
      <SiteFooter />
    </>
  );
}
