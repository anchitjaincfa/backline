import Link from "next/link";
import { BRAND } from "@/lib/config/branding";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pt-20">
      <Badge tone="signal" className="mb-5">
        Public demo — no signup required
      </Badge>
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-[var(--fg)] sm:text-5xl">
        {BRAND.tagline}
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-[var(--muted)]">{BRAND.oneLiner}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#verticals">
          <Button size="lg">See a live recovery case</Button>
        </a>
        <Link href="/how-it-works">
          <Button size="lg" variant="secondary">
            How it works
          </Button>
        </Link>
      </div>
    </section>
  );
}
