import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { signOut } from "./actions";

import { createClient, isConfigured } from "@/lib/supabase/server";

/**
 * Signed in, and that is all.
 *
 * Deliberately a weaker gate than /staff, which also requires the is_staff
 * flag. Everything here is scoped to what the signed in person may act on,
 * and that scoping is done in Postgres by get_my_identities and
 * update_profile, not by this file.
 */

export const metadata: Metadata = {
  title: { default: "Your dashboard", template: "%s | Indeez" },
  robots: { index: false, follow: false },
};

/** Never cache a page whose content depends on who is asking. */
export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isConfigured()) redirect("/");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in?next=/dashboard");

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <header className="border-line-soft flex flex-wrap items-baseline justify-between gap-3 border-b pb-5">
        <Link href="/dashboard" className="hover:opacity-80">
          <h1 className="font-display text-3xl tracking-tight">
            Your dashboard
          </h1>
        </Link>
        <div className="text-faint flex items-center gap-4 text-xs">
          <span>{user.email}</span>
          <form action={signOut}>
            <button type="submit" className="hover:text-fg transition-colors">
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="mt-8">{children}</main>
    </div>
  );
}
