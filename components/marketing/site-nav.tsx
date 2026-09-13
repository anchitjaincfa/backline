import Link from "next/link";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight text-[var(--fg)]">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-signal-500" aria-hidden />
            Backline
          </Link>
          <a href="/demo?vertical=hvac" className="sm:hidden">
            <Button size="sm">Live demo</Button>
          </a>
        </div>
        <nav className="flex items-center gap-5 text-sm text-[var(--muted)]">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-[var(--fg)]">
              {link.label}
            </Link>
          ))}
        </nav>
        <a href="/demo?vertical=hvac" className="hidden sm:block">
          <Button size="sm">Live demo</Button>
        </a>
      </div>
    </header>
  );
}
