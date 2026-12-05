import type { Metadata } from "next";
import Link from "next/link";

import { ArticleCard } from "./article-card";

import { site } from "@/lib/site";
import { getZineFeed } from "@/lib/zine-feed";

/**
 * The Zine, on the web.
 *
 * The same feed the app reads, and public: `get_zine_feed` is granted to
 * `anon`, so nobody has to sign in to read it. That is the point of putting
 * it here. It is the one part of Indeez that is worth something to a
 * stranger who has never heard of us, which makes it the best argument for
 * the rest of the site.
 *
 * Every card links to the publisher. We are a place people find the writing,
 * not a place that reproduces it.
 */

export const metadata: Metadata = {
  title: "The Zine",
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

/** Matches the hourly ingest. No point being fresher than the source. */
export const revalidate = 1800;

type Props = { searchParams: Promise<{ before?: string }> };

export default async function ZinePage({ searchParams }: Props) {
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
