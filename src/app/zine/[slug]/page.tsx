import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";

import { getPublishedArticle } from "@/lib/zine-article";
import { site } from "@/lib/site";

/**
 * A published Indeez original.
 *
 * This is what the app's "original" cards open, in its in-app browser, so it
 * is read on a phone far more often than on a desktop and should carry no
 * more weight than it needs to. No site header, no navigation: someone
 * arrived here to read one piece.
 *
 * The URL is stored as the article's `link` and is handed to the app, so it
 * must stay stable once published. See `src/lib/slug.ts`.
 */

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);

  if (!article) {
    return { title: "Article not found", robots: { index: false } };
  }

  return {
    title: article.title,
    description: article.description ?? undefined,
    alternates: { canonical: `${site.url}/zine/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.description ?? undefined,
      url: `${site.url}/zine/${article.slug}`,
      siteName: site.name,
      publishedTime: article.published_at ?? undefined,
      authors: article.publisher ? [article.publisher] : undefined,
    },
    twitter: { card: "summary_large_image", title: article.title },
  };
}

export default async function ZineArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);

  // A real 404 here, unlike the share pages. A share link is worth
  // converting even when its song has gone; a missing article is just
  // missing, and a soft 404 would get the URL indexed as a real page.
  if (!article) notFound();

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12 sm:py-16">
      <Link
        href="/"
        className="text-faint hover:text-fg text-xs tracking-wide uppercase transition-colors"
      >
        {site.name}
      </Link>

      <article className="mt-8">
        <h1 className="font-display text-3xl leading-[1.1] tracking-tight text-balance sm:text-4xl">
          {article.title}
        </h1>

        <p className="text-faint mt-4 text-sm">
          {[article.publisher, formatDate(article.published_at)]
            .filter(Boolean)
            .join(" · ")}
        </p>

        {article.description && (
          <p className="text-muted mt-5 text-lg leading-relaxed text-pretty">
            {article.description}
          </p>
        )}

        {article.image_url && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={article.image_url}
            alt=""
            className="bg-surface-2 mt-8 w-full rounded-2xl object-cover"
          />
        )}

        {/*
          react-markdown with raw HTML left off, which is the whole of the
          safety story here. Unlike the legal documents this prose comes from
          a form and lives in the database, so a pasted script tag has to be
          inert rather than merely unlikely. Do not add rehype-raw.
        */}
        <div className="legal-prose mt-10">
          <Markdown>{article.body}</Markdown>
        </div>
      </article>

      <footer className="border-line-soft text-faint mt-16 flex flex-wrap gap-x-5 gap-y-2 border-t pt-6 text-xs">
        <Link href="/" className="hover:text-fg transition-colors">
          {site.domain}
        </Link>
        <Link href="/privacy" className="hover:text-fg transition-colors">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-fg transition-colors">
          Terms
        </Link>
      </footer>
    </main>
  );
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
}
