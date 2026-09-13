import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServiceClient } from "@/lib/supabase/service-client";
import { normalizeVapiPayload } from "@/lib/normalize/vapi";
import { normalizeRetellPayload } from "@/lib/normalize/retell";
import { acceptProviderEvent } from "@/lib/domain/ingestion";
import { getVapiFixture } from "@/lib/fixtures/vapi-sample-events";
import { getRetellFixture } from "@/lib/fixtures/retell-sample-events";
import type { Provider } from "@/lib/types";

/**
 * POST /api/demo/inject
 *
 * Public, unauthenticated demo endpoint. Deliberate security boundary (design review): this
 * route resolves `fixtureId` against the fixed fixture library in lib/fixtures/*.ts and NEVER
 * accepts arbitrary raw payload JSON from the request body — an unknown fixtureId is a 400, not
 * a pass-through. `.strict()` on the schema below rejects any extra request field (e.g. someone
 * trying to smuggle a `payload` key) rather than silently ignoring it.
 *
 * `injectDemoFixture` is exported so app/demo/settings/actions.ts's Server Action can call the
 * same underlying logic directly instead of making this route fetch itself over HTTP.
 */

const InjectRequestSchema = z
  .object({
    organizationId: z.string().uuid(),
    provider: z.enum(["vapi", "retell"]),
    fixtureId: z.string().min(1),
  })
  .strict();

export class InjectFixtureError extends Error {
  code: "unknown_fixture" | "connection_create_failed";
  constructor(code: "unknown_fixture" | "connection_create_failed", message: string) {
    super(message);
    this.code = code;
  }
}

export interface InjectFixtureParams {
  organizationId: string;
  provider: Extract<Provider, "vapi" | "retell">;
  fixtureId: string;
}

export interface InjectFixtureResult {
  callId: string;
  connectionId: string;
  fixtureLabel: string;
}

export async function injectDemoFixture(params: InjectFixtureParams): Promise<InjectFixtureResult> {
  const { organizationId, provider, fixtureId } = params;

  const fixture = provider === "vapi" ? getVapiFixture(fixtureId) : getRetellFixture(fixtureId);
  if (!fixture) {
    throw new InjectFixtureError("unknown_fixture", `Unknown ${provider} fixture id "${fixtureId}".`);
  }

  const db = getServiceClient();

  const { data: existingConnection } = await db
    .from("provider_connections")
    .select("id, public_connection_id")
    .eq("organization_id", organizationId)
    .eq("provider", provider)
    .limit(1)
    .maybeSingle();

  let connection = existingConnection;
  if (!connection) {
    const { data: created, error } = await db
      .from("provider_connections")
      .insert({
        organization_id: organizationId,
        provider,
        auth_scheme: provider === "vapi" ? "vapi_bearer" : "retell_hmac_api_key",
        // Placeholder bytes, not a real secret — satisfies the live_scheme_requires_secret /
        // secret_columns_paired CHECK constraints on provider_connections. A fixture-injection
        // connection is never meant to verify a real signature; the webhook routes already
        // handle an undecryptable placeholder secret gracefully (a clear "not configured" 501).
        webhook_secret_encrypted: Buffer.from([0]),
        webhook_secret_iv: Buffer.from([0]),
        external_workspace_id: `demo-fixture-${provider}`,
      })
      .select("id, public_connection_id")
      .single();
    if (error || !created) {
      throw new InjectFixtureError("connection_create_failed", error?.message ?? "Failed to create a provider connection for this org.");
    }
    connection = created;
  }

  const event =
    provider === "vapi"
      ? normalizeVapiPayload({ providerConnectionId: connection.id, body: fixture.payload })
      : normalizeRetellPayload({ providerConnectionId: connection.id, body: fixture.payload });

  const result = await acceptProviderEvent({
    organizationId,
    providerConnectionId: connection.id,
    event,
    rawPayload: fixture.payload,
    authenticationStatus: "fixture",
  });

  return { callId: result.callId, connectionId: connection.id, fixtureLabel: fixture.label };
}

export async function POST(request: NextRequest) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = InjectRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await injectDemoFixture(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof InjectFixtureError) {
      const status = err.code === "unknown_fixture" ? 400 : 500;
      return NextResponse.json({ error: err.code, message: err.message }, { status });
    }
    console.error("[api/demo/inject] failed", err);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}