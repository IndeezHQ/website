import Link from "next/link";

import { ArticleRow } from "./article-row";

import { getAppStats } from "@/lib/app-stats";
import { getQueue } from "@/lib/zine-queue";
import type { ArticleStatus } from "@/lib/zine";

/**
 * The newsroom.
 *
 * It was built as a pending queue, which is what the spec describes. The
 * backend then settled the launch posture as **auto approve, per source**,
 * so ingested items go live immediately and the pending list is empty almost
 * all of the time.
 *
 * That inverts the daily job. The work is not approving what came in, it is
 * scanning what already went out and pulling the junk, so the default view
 * is what is live and Hide is the action nearest to hand. Pending stays as a
 * tab, because it fills the moment someone tightens a source.
 */

export const metadata = { title: "Newsroom" };

/**
 * "Live" is what is actually in the app, which is approved and featured
 * together. It was two tabs only because the RPC took a single status; it
 * now takes an array, so the view can match what a reader sees.
 */
const TABS: { key: string; label: string; statuses: ArticleStatus[] }[] = [
  { key: "live", label: "Live", statuses: ["approved", "featured"] },
  { key: "featured", label: "Featured", statuses: ["featured"] },
  { key: "pending", label: "Pending", statuses: ["pending"] },
  { key: "hidden", label: "Hidden", statuses: ["hidden"] },
];

type Props = {
  searchParams: Promise<{ status?: string; cursor?: string }>;
};

const EMPTY: Record<string, { title: string; body: string }> = {
  unconfigured: {
    title: "No Supabase credentials",
    body: "This environment has no NEXT_PUBLIC_SUPABASE_URL, so there is nothing to read. Expected on a bare preview.",
  },
  not_ready: {
    title: "Waiting on the backend",
    body: "The zine functions could not be found. They may have been renamed or rolled back.",
  },
  failed: {
    title: "Could not load the newsroom",
    body: "The call failed rather than returning nothing. Worth a look at the server logs.",
  },
};

export default async function NewsroomPage({ searchParams }: Props) {
  const params = await searchParams;
  const tab = TABS.find((t) => t.key === params.status) ?? TABS[0];

  const [page, stats] = await Promise.all([
    getQueue({
      statuses: tab.statuses,
      sourceType: null,
      cursor: params.cursor ?? null,
    }),
    getAppStats(),
  ]);

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Newsroom</h2>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/staff/newsroom/sources"
            className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors"
          >
            Sources
          </Link>
          <Link
            href="/staff/newsroom/original"
            className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors"
          >
            Write an original
          </Link>
        </div>
      </div>

      <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">
        Sources publish straight to the app. The job here is to read what went
        out and pull anything that should not have.
      </p>

      <nav className="mt-5 flex flex-wrap gap-2">
        {TABS.map((item) => {
          const active = item.key === tab.key;
          // A tab over two statuses shows their sum, which is the number a
          // person would get by counting what is in the app.
          const count = stats
            ? item.statuses.reduce((n, s) => n + stats.zine[s], 0)
            : undefined;
          return (
            <Link
              key={item.key}
              href={`/staff/newsroom?status=${item.key}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-xs transition-colors ${
                active
                  ? "border-accent bg-accent/15 text-fg"
                  : "border-line text-muted hover:border-fg/30 hover:text-fg"
              }`}
            >
              {item.label}
              {count !== undefined && (
                <span className="text-faint ml-1.5">{count}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {!page.ok ? (
        <Notice {...EMPTY[page.reason]} />
      ) : page.articles.length === 0 ? (
        <Notice
          title="Nothing here"
          body={
            tab.key === "pending"
              ? "Nothing is waiting, which is what auto approve is meant to look like."
              : "No articles with this status."
          }
        />
      ) : (
        <>
          <ul className="mt-6 flex flex-col gap-3">
            {page.articles.map((article) => (
              <ArticleRow key={article.id} article={article} />
            ))}
          </ul>

          {page.nextCursor && (
            <Link
              href={`/staff/newsroom?status=${tab.key}&cursor=${encodeURIComponent(page.nextCursor)}`}
              className="border-line hover:border-fg/30 mt-6 inline-block rounded-full border px-5 py-2.5 text-xs transition-colors"
            >
              Older
            </Link>
          )}
        </>
      )}
    </section>
  );
}

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="border-line-soft bg-surface/40 mt-6 rounded-2xl border p-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
        {body}
      </p>
    </div>
  );
}
