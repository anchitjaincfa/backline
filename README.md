# Backline

**The safety net behind your AI receptionist.**

When your AI phone bot (Vapi, Retell, ...) drops, misreads, or loses a call, Backline catches
it, scores it against a 4-dimensional outcome model, opens a recovery case with an SLA, and
delivers a real "morning briefing" so a human can win the booking back before it's gone.

## What's real vs. simulated in this build

This is a from-scratch product build with no live customer accounts. Everything on the data
path is real, production-shaped code:

- **Real webhook endpoints** (`/api/webhooks/vapi/[connectionId]`, `/api/webhooks/retell/[connectionId]`)
  implementing each provider's actual documented payload shape and signature-verification scheme.
  They are not wired to a live Vapi/Retell account (we don't have one) — you'd paste your own
  provider's webhook URL and signing secret into Settings to go live.
- **Real Postgres schema** (Supabase) with idempotent multi-event merging, an append-only audit/
  activity ledger, a consent ledger, and tenant-integrity constraints enforced by the database
  itself, not just application code.
- **Real scoring engine** producing an evidence-backed, correctable assessment, not a static label.
- **Real email delivery** via Resend for the morning briefing, in two modes: an always-available
  HTML preview, and a provider-test send that hits Resend's real API and persists the returned
  message ID.

What's simulated, and labeled as such in the UI: the four demo businesses (HVAC, dental, auto
repair, plumbing) and their call history are seeded fixtures, not live traffic; "connecting" a
provider in the public demo stores a config row rather than reaching a real Vapi/Retell account.

## Architecture

Next.js 16 (App Router) + TypeScript + Tailwind v4, deployed on Vercel. All data access is
server-only (Server Components + Server Actions + webhook routes) against a Supabase Postgres
schema (`backline`) using the service-role connection — there is no client-side Supabase SDK
usage anywhere in this app. The public, no-login demo isolates each visitor's mutable data in
its own `demo_session` organization via a signed, TTL'd cookie, re-validated on every request.

This plan went through 5 rounds of adversarial review (Codex) before any code was written:
outcome model, schema, tenant-integrity constraints, and the RLS-substitution architecture were
all pressure-tested and revised across those rounds.
