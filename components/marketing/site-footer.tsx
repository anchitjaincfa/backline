import Link from "next/link";
import { BRAND } from "@/lib/config/branding";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
              <span className="inline-block h-2 w-2 rounded-full bg-signal-500" aria-hidden />
              {BRAND.name}
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">{BRAND.tagline}</p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
            <Link href="/" className="hover:text-[var(--fg)]">
              Home
            </Link>
            <Link href="/how-it-works" className="hover:text-[var(--fg)]">
              How it works
            </Link>
            <Link href="/pricing" className="hover:text-[var(--fg)]">
              Pricing
            </Link>
            <a href="/demo?vertical=hvac" className="hover:text-[var(--fg)]">
              Live demo
            </a>
          </nav>
        </div>
        <p className="mt-8 text-xs text-[var(--muted)]">
          {BRAND.name} is an independent product built to work with Vapi, Retell, Bland, and Synthflow. It is not
          affiliated with, endorsed by, or partnered with any of these companies.
        </p>
      </div>
    </footer>
  );
}
