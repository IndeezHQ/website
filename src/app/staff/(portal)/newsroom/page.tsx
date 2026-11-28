import Link from "next/link";

import { ArticleRow } from "./article-row";

import { getFeedQueue } from "@/lib/zine-queue";

/**
 * The newsroom feed queue.
 *
 * The working part of the portal, and the piece the mobile app is waiting
 * on: nothing reaches the Zine tab until somebody approves it here.
 *
 * Sources and the originals editor are the next two passes. See
 * INDEEZ_STAFF_PORTAL_SPEC.md §3c.
 */
export const metadata = { title: "Newsroom" };

const EMPTY: Record<string, { title: string; body: string }> = {
  unconfigured: {
    title: "No Supabase credentials",
    body: "This environment has no NEXT_PUBLIC_SUPABASE_URL, so there is nothing to read. Expected on a bare preview.",
  },
  not_ready: {
    title: "Waiting on the backend",
    body: "The staff feed queue RPC is not deployed yet. The page is built and will fill in on its own once it lands.",
  },
  failed: {
    title: "Could not load the queue",
    body: "The call failed rather than returning nothing. Worth a look at the server logs.",
  },
};

export default async function NewsroomPage() {
  const queue = await getFeedQueue();

  if (!queue.ok) {
    const { title, body } = EMPTY[queue.reason];
    return (
      <section>
        <Heading />
        <div className="border-line-soft bg-surface/40 mt-6 rounded-2xl border p-8 text-center">
          <p className="font-medium">{title}</p>
          <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
            {body}
          </p>
        </div>
      </section>
    );
  }

  const pending = queue.articles.filter((a) => a.status === "pending");

  return (
    <section>
      <Heading count={queue.articles.length} pending={pending.length} />

      {queue.articles.length === 0 ? (
        <div className="border-line-soft bg-surface/40 mt-6 rounded-2xl border p-8 text-center">
          <p className="font-medium">Nothing in the queue</p>
          <p className="text-muted mt-2 text-sm">
            The ingest job has not brought anything in yet.
          </p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {queue.articles.map((article) => (
            <ArticleRow key={article.id} article={article} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Heading({
  count,
  pending,
}: { count?: number; pending?: number } = {}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Feed queue</h2>
        <Link
          href="/staff/newsroom/original"
          className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors"
        >
          Write an original
        </Link>
      </div>
      <p className="text-muted mt-2 text-sm">
        Incoming articles from the publications we follow. Only approved and
        featured ones reach the app.
        {count !== undefined && (
          <>
            {" "}
            <span className="text-faint">
              {count} in view, {pending} still to review.
            </span>
          </>
        )}
      </p>
    </>
  );
}
