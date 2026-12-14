import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getStaffSession } from "@/lib/staff";

/**
 * The gate.
 *
 * Signed out goes to the sign in page. Signed in but not staff gets a 404,
 * not a "you are not authorised": the portal should not confirm to a curious
 * logged in user that there is a staff area here at all.
 *
 * This decides what renders. It is not what keeps the data safe, which is
 * RLS and the staff RPCs in Postgres. If this check were somehow skipped,
 * the pages behind it would render empty rather than leak.
 *
 * No section nav. The Newsroom and Stats are two different jobs reached
 * from two tiles on the dashboard, and a row of tabs across the top of
 * both of them puts the other one back in your way: it says they are
 * one thing with a switch, which is the arrangement they were pulled
 * out of. The way between them is the dashboard, as it is for the Zine
 * and the player.
 */

export const metadata: Metadata = {
  title: { default: "Staff", template: "%s | Indeez Staff" },
  robots: { index: false, follow: false },
};

/** Never cache a page whose content depends on who is asking. */
export const dynamic = "force-dynamic";

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStaffSession();

  if (!session) redirect("/sign-in?next=/staff");
  if (!session.isStaff) notFound();

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <header className="border-line-soft flex flex-wrap items-baseline justify-between gap-3 border-b pb-5">
        <div>
          <h1 className="font-display text-3xl tracking-tight">Staff</h1>
          <p className="text-faint mt-1 text-xs">
            Indeez internal. Not for sharing.
          </p>
        </div>
        <div className="text-faint flex items-center gap-4 text-xs">
          <span>{session.email}</span>
          <Link href="/dashboard" className="hover:text-fg transition-colors">
            Your dashboard
          </Link>
        </div>
      </header>

      <main className="mt-8">{children}</main>
    </div>
  );
}
