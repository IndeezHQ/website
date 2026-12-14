import { redirect } from "next/navigation";

/**
 * /staff lands on the Newsroom.
 *
 * It used to be App stats, which put the numbers in front of whoever
 * opened the portal and the one section that is actually worked in
 * last in the row. The newsroom is a daily job; the numbers are a
 * weekly glance.
 *
 * A redirect rather than moving the newsroom up here, because it has
 * children (/sources, /original) and they belong under it.
 *
 * The gate is the layout's, and it runs for this and for the newsroom
 * alike, so somebody who is not staff gets the same 404 either way.
 */
export default function StaffIndexPage() {
  redirect("/staff/newsroom");
}
