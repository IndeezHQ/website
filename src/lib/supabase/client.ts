import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client for the browser. Used only by the staff sign in form,
 * which needs to call `signInWithPassword` and have the SDK write the
 * session cookies the server then reads.
 *
 * Everything that reads or writes data does so on the server. The browser
 * holds a session, not a data layer.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
