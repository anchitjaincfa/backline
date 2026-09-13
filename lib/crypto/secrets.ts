import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";

/**
 * AES-256-GCM envelope encryption for provider_connections webhook secrets (v1 simplification
 * accepted in planning round 4: no KMS, one app-level master key from an env var, versioned so
 * it can be rotated later). Never log the plaintext secret or the master key.
 */
const KEY_VERSION = 1;

function getMasterKey(): Buffer {
  const raw = process.env.BACKLINE_SECRET_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error(
      "BACKLINE_SECRET_ENCRYPTION_KEY is not configured. Generate one with " +
        "`openssl rand -base64 32` and set it in the Vercel project's environment variables."
    );
  }
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("BACKLINE_SECRET_ENCRYPTION_KEY must decode to exactly 32 bytes (AES-256).");
  }
  return key;
}

export interface EncryptedSecret {
  ciphertext: Buffer;
  iv: Buffer;
  authTag: Buffer;
  keyVersion: number;
}

export function encryptSecret(plaintext: string): EncryptedSecret {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getMasterKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return { ciphertext, iv, authTag: cipher.getAuthTag(), keyVersion: KEY_VERSION };
}

export function decryptSecret(secret: EncryptedSecret): string {
  if (secret.keyVersion !== KEY_VERSION) {
    throw new Error(`Unsupported secret key version ${secret.keyVersion}; only ${KEY_VERSION} is configured.`);
  }
  const decipher = createDecipheriv("aes-256-gcm", getMasterKey(), secret.iv);
  decipher.setAuthTag(secret.authTag);
  return Buffer.concat([decipher.update(secret.ciphertext), decipher.final()]).toString("utf8");
}

/** Constant-time-safe hash for storing/looking up payload hashes (webhook_events.payload_hash). */
export function hashPayload(raw: string | Buffer): Buffer {
  return createHash("sha256").update(raw).digest();
}

/**
 * Verifies a Retell webhook signature: HMAC-SHA256 over `${timestamp}.${rawBody}` using the
 * Retell-issued, webhook-capable API key as the signing secret. See
 * https://docs.retellai.com/features/secure-webhook — Retell checks a 5-minute timestamp
 * window; callers of this function must pass the raw, unparsed request body.
 */
export function verifyRetellSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  timestampHeader: string | null;
  signingSecret: string;
  maxSkewSeconds?: number;
}): { valid: boolean; reason?: string } {
  const { rawBody, signatureHeader, timestampHeader, signingSecret, maxSkewSeconds = 300 } = params;
  if (!signatureHeader || !timestampHeader) return { valid: false, reason: "missing_headers" };

  const timestampMs = Number(timestampHeader);
  if (!Number.isFinite(timestampMs)) return { valid: false, reason: "invalid_timestamp" };
  const skewSeconds = Math.abs(Date.now() - timestampMs) / 1000;
  if (skewSeconds > maxSkewSeconds) return { valid: false, reason: "timestamp_out_of_window" };

  const { createHmac, timingSafeEqual } = require("node:crypto") as typeof import("node:crypto");
  const expected = createHmac("sha256", signingSecret).update(`${timestampHeader}.${rawBody}`).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(signatureHeader.replace(/^v1[,=]/, ""), "hex");
  if (expectedBuf.length !== actualBuf.length) return { valid: false, reason: "length_mismatch" };
  return { valid: timingSafeEqual(expectedBuf, actualBuf) };
}

/**
 * Verifies a Vapi webhook: Vapi can be configured to send a Backline-generated bearer token or
 * an HMAC-signed request (`X-Vapi-Secret` legacy header, or a configured HMAC scheme). v1
 * supports the bearer-token comparison scheme; HMAC is validated the same way as Retell's once
 * a customer configures it. See https://docs.vapi.ai/server-url/server-authentication.
 */
export function verifyVapiBearer(params: { authorizationHeader: string | null; expectedSecret: string }): boolean {
  const { authorizationHeader, expectedSecret } = params;
  if (!authorizationHeader) return false;
  const token = authorizationHeader.replace(/^Bearer\s+/i, "");
  const { timingSafeEqual } = require("node:crypto") as typeof import("node:crypto");
  const a = Buffer.from(token);
  const b = Buffer.from(expectedSecret);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
