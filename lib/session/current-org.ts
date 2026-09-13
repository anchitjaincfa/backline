import "server-only";
import { cookies } from "next/headers";
import { getServiceClient } from "@/lib/supabase/service-client";
import { DEMO_SESSION_COOKIE, signSessionCookie, verifySessionCookie } from "@/lib/session/cookie";
import type { Vertical } from "@/lib/types";

/**
 * Single, frozen "what organization am I acting as" resolver (Codex round-3/4 seam
 * requirement: every server action/component uses THIS, never its own cookie-parsing logic).
 * Never memoize/cache this across requests — see the caching-leakage discussion in PLAN.md;
 * `cookies()` must be read fresh on every call.
 */
export async function getCurrentOrganizationId(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  const demoSessionId = await verifySessionCookie(raw);
  if (!demoSessionId) return null;

  const db = getServiceClient();
  const { data: session } = await db
    .from("demo_sessions")
    .select("organization_id, organizations!inner(expires_at, kind)")
    .eq("id", demoSessionId)
    .maybeSingle();
  if (!session) return null;

  const org = session.organizations as unknown as { expires_at: string | null; kind: string };
  if (org.kind !== "demo_session" || !org.expires_at || new Date(org.expires_at) < new Date()) {
    return null; // expired or malformed — caller (middleware) will bootstrap a fresh session
  }

  // Touch last_seen_at opportunistically (best-effort, never block the request on it).
  void db.from("demo_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", demoSessionId);

  return session.organization_id;
}

/**
 * Clones a demo_template organization into a fresh, isolated demo_session organization and
 * returns the signed cookie value to set. Only called from middleware.ts (which can set
 * cookies) — Server Components cannot set cookies, only read them.
 */
export async function bootstrapDemoSession(vertical: Vertical, ttlMinutes = 120): Promise<{ cookieValue: string; organizationId: string }> {
  const db = getServiceClient();
  const { data: template, error: templateError } = await db
    .from("organizations")
    .select("id")
    .eq("kind", "demo_template")
    .eq("vertical", vertical)
    .single();
  if (templateError || !template) throw new Error(`No demo_template organization for vertical "${vertical}"`);

  const { data: newOrgId, error: cloneError } = await db.rpc("clone_demo_organization", {
    p_template_id: template.id,
    p_ttl_minutes: ttlMinutes,
  });
  if (cloneError || !newOrgId) throw new Error(`Failed to clone demo organization: ${cloneError?.message}`);

  const { data: session, error: sessionError } = await db
    .from("demo_sessions")
    .select("id")
    .eq("organization_id", newOrgId)
    .single();
  if (sessionError || !session) throw new Error(`Failed to resolve new demo session: ${sessionError?.message}`);

  // Opportunistic cleanup — cheap enough to run inline occasionally rather than needing a
  // separate cron job wired up for this v1 (see backline.cleanup_expired_demo_sessions()).
  if (Math.random() < 0.05) void db.rpc("cleanup_expired_demo_sessions");

  return { cookieValue: await signSessionCookie(session.id), organizationId: newOrgId as string };
}
