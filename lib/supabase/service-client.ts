import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Postgres access via the service-role key. There is NO client-side Supabase
 * usage anywhere in this app (see README + PLAN.md for the tenant-isolation rationale) — this
 * module must never be imported from a "use client" component or shipped to the browser.
 * Every query against the `backline` schema goes through this client.
 *
 * Deliberately typed as SupabaseClient<any, any, any> rather than generated from a Database
 * type: passing `db: { schema: "backline" }` to createClient() without a matching Database
 * generic collapses every .from(table) row type to `never` (not `any`) across the whole app —
 * that cascaded into ~80 spurious errors in every file that queries the DB. A hand-maintained
 * Database type for 20 tables would be one more place to keep in sync with the schema and its
 * own source of drift; application code already gets its real type safety from lib/types.ts
 * (Call, RecoveryCase, etc.) at the boundaries, so relaxing the client itself to `any` rows is
 * the pragmatic tradeoff here, not a correctness regression.
 */
type ServiceClient = SupabaseClient<any, any, any>;
let cached: ServiceClient | null = null;

export function getServiceClient(): ServiceClient {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured. Set them in the Vercel " +
        "project's environment variables (never expose the service-role key to the client)."
    );
  }

  cached = createClient<any, any, any>(url, key, {
    db: { schema: "backline" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
