import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client for server components, route handlers and server actions.
 *
 * Reads the session from cookies and acts **as the signed in user**, so
 * every query is subject to RLS. That is the point: the staff gate lives in
 * Postgres, and a client that bypassed it would move the gate into this
 * repo, where a missed check is a silent hole rather than a failed query.
 *
 * There is deliberately no service role client here. If one is ever needed,
 * it belongs in a single named module with a comment explaining why, not as
 * a convenience next to this.
 */
export async function createClient() {
  const store = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (toSet) => {
          try {
            for (const { name, value, options } of toSet) {
              store.set(name, value, options);
            }
          } catch {
            // Server components cannot set cookies. The session is refreshed
            // in proxy.ts instead, which can, so this is the expected path
            // rather than an error worth surfacing.
          }
        },
      },
    }
  );
}

/** True when the site has no Supabase credentials, as on a bare preview. */
export function isConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
