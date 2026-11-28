import Link from "next/link";

import { ArticleRow } from "./article-row";

import { getQueue, getZineCounts } from "@/lib/zine-queue";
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

const TABS: { status: ArticleStatus; label: string }[] = [
  { status: "approved", label: "Live" },
  { status: "featured", label: "Featured" },
  { status: "pending", label: "Pending" },
  { status: "hidden", label: "Hidden" },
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
    body: "The zine RPCs are written but not applied to the database yet. This page fills in on its own once they are.",
  },
  failed: {
    title: "Could not load the newsroom",
    body: "The call failed rather than returning nothing. Worth a look at the server logs.",
  },
};

export default async function NewsroomPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = isStatus(params.status) ? params.status : "approved";

  const [page, counts] = await Promise.all([
    getQueue({ status, sourceType: null, cursor: params.cursor ?? null }),
    getZineCounts(),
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
        {TABS.map((tab) => {
          const active = tab.status === status;
          const count = counts?.[tab.status];
          return (
            <Link
              key={tab.status}
              href={`/staff/newsroom?status=${tab.status}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-xs transition-colors ${
                active
                  ? "border-accent bg-accent/15 text-fg"
                  : "border-line text-muted hover:border-fg/30 hover:text-fg"
              }`}
            >
              {tab.label}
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
            status === "pending"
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
              href={`/staff/newsroom?status=${status}&cursor=${encodeURIComponent(page.nextCursor)}`}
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

const isStatus = (v: unknown): v is ArticleStatus =>
  typeof v === "string" &&
  ["pending", "approved", "hidden", "featured"].includes(v);
