import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed, opaque session-cookie helpers. The cookie carries only a random demo_sessions.id —
 * never an organization_id directly — so a forged/tampered cookie can't be pointed at an
 * arbitrary organization; the id is looked up server-side and re-validated (expiry, still a
 * demo_session) on every request. See lib/session/current-org.ts for that lookup and
 * PLAN.md / README.md for why this replaces Supabase anonymous-auth + RLS in this app's
 * specific architecture (no client-side DB access exists at all).
 */
export const DEMO_SESSION_COOKIE = "backline_demo_session";

function getSigningSecret(): string {
  const secret = process.env.BACKLINE_SESSION_SIGNING_SECRET;
  if (!secret) {
    throw new Error(
      "BACKLINE_SESSION_SIGNING_SECRET is not configured. Generate one with `openssl rand -base64 32`."
    );
  }
  return secret;
}

export function signSessionCookie(demoSessionId: string): string {
  const signature = createHmac("sha256", getSigningSecret()).update(demoSessionId).digest("base64url");
  return `${demoSessionId}.${signature}`;
}

export function verifySessionCookie(cookieValue: string | undefined | null): string | null {
  if (!cookieValue) return null;
  const [demoSessionId, signature] = cookieValue.split(".");
  if (!demoSessionId || !signature) return null;
  const expected = createHmac("sha256", getSigningSecret()).update(demoSessionId).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return demoSessionId;
}
