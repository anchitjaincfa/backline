import "server-only";

/**
 * Signed, opaque session-cookie helpers, built on Web Crypto (SubtleCrypto) rather than
 * node:crypto so this module works unmodified in both the Node runtime (Server
 * Actions/Components) and the Edge runtime (middleware.ts runs on Edge by default). The cookie
 * carries only a random demo_sessions.id — never an organization_id directly — so a
 * forged/tampered cookie can't be pointed at an arbitrary organization; the id is looked up
 * server-side and re-validated (expiry, still a demo_session) on every request. See
 * lib/session/current-org.ts for that lookup and README.md for why this replaces Supabase
 * anonymous-auth + RLS in this app's specific architecture (no client-side DB access exists).
 */
export const DEMO_SESSION_COOKIE = "backline_demo_session";

let cachedKey: CryptoKey | null = null;

async function getSigningKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;
  const secret = process.env.BACKLINE_SESSION_SIGNING_SECRET;
  if (!secret) {
    throw new Error(
      "BACKLINE_SESSION_SIGNING_SECRET is not configured. Generate one with `openssl rand -base64 32`."
    );
  }
  cachedKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
  return cachedKey;
}

function toBase64Url(bytes: ArrayBuffer): string {
  const binary = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(value.length + ((4 - (value.length % 4)) % 4), "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export async function signSessionCookie(demoSessionId: string): Promise<string> {
  const key = await getSigningKey();
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(demoSessionId));
  return `${demoSessionId}.${toBase64Url(signature)}`;
}

export async function verifySessionCookie(cookieValue: string | undefined | null): Promise<string | null> {
  if (!cookieValue) return null;
  const dotIndex = cookieValue.lastIndexOf(".");
  if (dotIndex < 1) return null;
  const demoSessionId = cookieValue.slice(0, dotIndex);
  const signature = cookieValue.slice(dotIndex + 1);
  try {
    const key = await getSigningKey();
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      new TextEncoder().encode(demoSessionId)
    );
    return valid ? demoSessionId : null;
  } catch {
    return null;
  }
}
