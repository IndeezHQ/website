import { redirect } from "next/navigation";

/**
 * This was /account for about a day. It is /dashboard now, because that is
 * what it became: a place to get to things, not a settings screen.
 *
 * Kept as a redirect rather than deleted. The old path shipped, so it is
 * in at least one person's history, and a 404 is a worse thing to hand
 * them than a hop.
 */
export default function AccountRedirect() {
  redirect("/dashboard");
}
