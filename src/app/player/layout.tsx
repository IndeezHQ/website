import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient, isConfigured } from "@/lib/supabase/server";

/**
 * Signed in, same weak gate as the dashboard: everything the player can
 * reach is scoped in Postgres by `get_liked_songs` and by RLS on
 * `play_events`, not here.
 *
 * Its own route rather than a dashboard child, because the now-playing
 * bar is fixed to the window and wants the whole page, and because
 * /dashboard/[profileId] is a dynamic segment this would have to keep
 * winning against.
 */

export const metadata: Metadata = {
  title: "Player",
  robots: { index: false, follow: false },
};

/** Never cache a page whose content depends on who is asking. */
export const dynamic = "force-dynamic";

export default async function PlayerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isConfigured()) redirect("/");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in?next=/player");

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <header className="border-line-soft flex flex-wrap items-baseline justify-between gap-3 border-b pb-5">
        <h1 className="font-display text-3xl tracking-tight">Player</h1>
        <Link
          href="/dashboard"
          className="text-faint hover:text-fg text-xs transition-colors"
        >
          Your dashboard
        </Link>
      </header>

      <main className="mt-8">{children}</main>
    </div>
  );
}
