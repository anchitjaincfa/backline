import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Postgres access via the service-role key. There is NO client-side Supabase
 * usage anywhere in this app (see README + PLAN.md for the tenant-isolation rationale) — this
 * module must never be imported from a "use client" component or shipped to the browser.
 * Every query against the `backline` schema goes through this client.
 *
 * Typed as ReturnType<typeof createClient> rather than the bare SupabaseClient type: that bare
 * type's schema generic defaults to "public", which doesn't match what createClient actually
 * infers when given { db: { schema: "backline" } } below — annotating against it is a type
 * mismatch, not a real bug, so let the type follow the call instead of fighting it.
 */
type ServiceClient = ReturnType<typeof createClient>;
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

  cached = createClient(url, key, {
    db: { schema: "backline" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
