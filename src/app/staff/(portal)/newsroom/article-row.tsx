"use client";

import { useState, useTransition } from "react";

import { setArticleStatus } from "./actions";

import { QUEUE_ACTIONS, type FeedArticle, type QueueAction } from "@/lib/zine";

/**
 * One article in the queue.
 *
 * Note what is rendered: headline, a short excerpt, a thumbnail and a link
 * out. Never the publisher's body, which is why `FeedArticle` has no such
 * field. The excerpt is clamped as well, because a feed's "description" is
 * sometimes the whole piece.
 */

const LABELS: Record<QueueAction, string> = {
  approved: "Approve",
  featured: "Feature",
  hidden: "Hide",
};

const STATUS_STYLE: Record<string, string> = {
  pending: "border-line text-faint",
  approved: "border-accent/50 text-accent",
  featured: "border-volt/50 text-volt",
  hidden: "border-line text-faint line-through",
};

export function ArticleRow({ article }: { article: FeedArticle }) {
  const [status, setStatus] = useState(article.status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function move(to: QueueAction) {
    setError(null);
    const previous = status;
    // Optimistic: curating a queue means many clicks in a row, and waiting
    // for a round trip on each one makes the job feel slower than it is.
    setStatus(to);

    startTransition(async () => {
      const result = await setArticleStatus(article.id, to);
      if (!result.ok) {
        setStatus(previous);
        setError(result.error);
      }
    });
  }

  return (
    <li className="border-line-soft bg-surface/40 rounded-2xl border p-4">
      <div className="flex gap-4">
        {article.image_url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={article.image_url}
            alt=""
            className="bg-surface-2 h-20 w-20 shrink-0 rounded-lg object-cover"
            loading="lazy"
          />
        ) : (
          <div className="bg-surface-2 text-faint flex h-20 w-20 shrink-0 items-center justify-center rounded-lg text-[0.6rem]">
            No image
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-base leading-snug font-medium text-balance">
              {article.title || "Untitled"}
            </p>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[0.65rem] tracking-wide uppercase ${
                STATUS_STYLE[status] ?? STATUS_STYLE.pending
              }`}
            >
              {status}
            </span>
          </div>

          <p className="text-faint mt-1 text-xs">
            {[
              article.publisher,
              article.author,
              formatDate(article.published_at),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>

          {article.description && (
            <p className="text-muted mt-2 line-clamp-2 text-sm leading-relaxed">
              {article.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {QUEUE_ACTIONS.map((action) => (
              <button
                key={action}
                type="button"
                disabled={pending || status === action}
                onClick={() => move(action)}
                className="border-line hover:border-fg/30 rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40"
              >
                {LABELS[action]}
              </button>
            ))}

            {article.link && (
              <a
                href={article.link}
                target="_blank"
                rel="noreferrer"
                className="text-faint hover:text-fg ml-auto text-xs underline underline-offset-4 transition-colors"
              >
                Read at the publisher
              </a>
            )}
          </div>

          {error && <p className="text-accent mt-2 text-xs">{error}</p>}
        </div>
      </div>
    </li>
  );
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}
