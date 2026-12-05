import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ArticleCard } from "./article-card";

import { site } from "@/lib/site";
import { createClient, isConfigured } from "@/lib/supabase/server";
import { getZineFeed } from "@/lib/zine-feed";

/**
 * The Zine, on the web.
 *
 * Behind the sign in wall, by product decision: the Zine is a reason to
 * have an account rather than a reason to visit.
 *
 * The RPC is still granted to `anon`, so this is our gate and not the
 * backend's. Worth knowing if it ever opens up again: nothing has to
 * change but this page.
 *
 * Every card links to the publisher. We are a place people find the
 * writing, not a place that reproduces it.
 */

export const metadata: Metadata = {
  title: "The Zine",
  // Nothing to index behind a login.
  robots: { index: false, follow: true },
  description:
    "Independent music writing, gathered from the publications worth reading. Reviews, interviews and news from the UK, the US and beyond.",
  alternates: { canonical: `${site.url}/zine` },
  openGraph: {
    type: "website",
    title: `The Zine | ${site.name}`,
    description:
      "Independent music writing, gathered from the publications worth reading.",
    url: `${site.url}/zine`,
    siteName: site.name,
  },
};

/** Per visitor now that it is gated, so there is nothing to revalidate. */
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ before?: string }> };

export default async function ZinePage({ searchParams }: Props) {
  if (!isConfigured()) redirect("/");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/zine");

  const { before } = await searchParams;
  const { items, nextCursor } = await getZineFeed(before ?? null);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-balance sm:text-5xl">
          The Zine
        </h1>
        <p className="text-muted mt-5 leading-relaxed text-pretty">
          Independent music writing, gathered from the publications worth
          reading. Every story links straight to the people who wrote it.
        </p>
      </header>

      {items.length === 0 ? (
        <div className="border-line-soft bg-surface/40 mt-12 rounded-2xl border p-10 text-center">
          <p className="font-medium">Nothing to read just yet</p>
          <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
            The feed is being gathered. Try again shortly.
          </p>
        </div>
      ) : (
        <>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ArticleCard key={item.id} item={item} />
            ))}
          </ul>

          {nextCursor && (
            <div className="mt-12 flex justify-center">
              <Link
                href={`/zine?before=${encodeURIComponent(nextCursor)}`}
                className="border-line hover:border-fg/30 rounded-full border px-6 py-3 text-sm font-medium transition-colors"
              >
                Older stories
              </Link>
            </div>
          )}

          {before && (
            <p className="mt-6 text-center">
              <Link
                href="/zine"
                className="text-faint hover:text-fg text-xs transition-colors"
              >
                Back to the latest
              </Link>
            </p>
          )}
        </>
      )}

      <p className="text-faint mt-16 max-w-2xl text-xs leading-relaxed">
        Headlines, excerpts and links only. The writing belongs to the
        publications that produced it, and reading it happens on their pages.
      </p>
    </div>
  );
}
