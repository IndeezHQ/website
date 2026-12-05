import { redirect } from "next/navigation";

/**
 * The staff door, kept as a redirect.
 *
 * There is one sign in now. This path is in people's bookmarks and in the
 * handover notes, so it stays and sends them to the right place rather than
 * 404ing on them.
 */
export default function StaffSignInPage() {
  redirect("/sign-in?next=/staff");
}
