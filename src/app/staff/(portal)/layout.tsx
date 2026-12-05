import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { StaffNav } from "./staff-nav";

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
        <p className="text-faint text-xs">{session.email}</p>
      </header>

      <StaffNav />

      <main className="mt-8">{children}</main>
    </div>
  );
}
