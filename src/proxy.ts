import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps the Supabase session cookie fresh.
 *
 * Next 16 renamed middleware to proxy; this is that file. Access tokens are
 * short lived, and a server component cannot set a cookie, so without
 * something at this layer a staff member is signed out roughly every hour
 * mid-task.
 *
 * The matcher is deliberately narrow: only the areas that have a session
 * at all. The marketing site is static and public, and running this
 * on it would make every page dynamic and add a Supabase round trip to
 * pages that have no session to speak of.
 */
export const config = {
  matcher: [
    "/staff/:path*",
    "/dashboard/:path*",
    "/player/:path*",
    "/player",
    "/zine/:path*",
    "/zine",
  ],
};

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser, not getSession: this revalidates the token with Supabase rather
  // than trusting what the cookie claims. The whole gate hangs off it.
  await supabase.auth.getUser();

  return response;
}
