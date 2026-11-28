"use client";

import { useState, useTransition } from "react";

import { setArticleStatus } from "./actions";

import type { ArticleStatus, QueueArticle, QueueAction } from "@/lib/zine";

/**
 * One article in the newsroom.
 *
 * Note what is rendered: headline, a short excerpt, a thumbnail and a link
 * out. Never the publisher's body, which is why `QueueArticle` has no such
 * field. The excerpt is clamped too, because a feed's "description" is
 * sometimes the whole piece.
 *
 * Hiding asks for a reason. Everything else is one click: hiding is the
 * decision somebody may have to defend in a fortnight, and the reason is
 * what makes that possible.
 */

const STATUS_STYLE: Record<ArticleStatus, string> = {
  pending: "border-line text-faint",
  approved: "border-accent/50 text-accent",
  featured: "border-volt/50 text-volt",
  hidden: "border-line text-faint line-through",
};

export function ArticleRow({ article }: { article: QueueArticle }) {
  const [status, setStatus] = useState(article.status);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();

  function move(to: QueueAction, reason?: string) {
    setError(null);
    setAsking(false);
    const previous = status;
    // Optimistic: curating is many decisions in a row, and a round trip on
    // each one makes the job feel slower than it is.
    setStatus(to);

    startTransition(async () => {
      const result = await setArticleStatus(article.id, to, reason);
      if (!result.ok) {
        setStatus(previous);
        setError(result.error);
      }
    });
  }

  /** Approve is only meaningful on something that is not already live. */
  const actions: QueueAction[] = [
    ...(status === "approved" || status === "featured"
      ? []
      : (["approved"] as const)),
    ...(status === "featured" ? [] : (["featured"] as const)),
    ...(status === "hidden" ? [] : (["hidden"] as const)),
  ];

  const LABELS: Record<QueueAction, string> = {
    approved: status === "hidden" ? "Restore" : "Approve",
    featured: "Feature",
    hidden: "Hide",
  };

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
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[0.65rem] tracking-wide uppercase ${STATUS_STYLE[status]}`}
            >
              {status}
            </span>
          </div>

          <p className="text-faint mt-1 text-xs">
            {[
              article.publisher ?? article.source_name,
              formatDate(article.published_at),
              article.source_type === "original" ? "Indeez original" : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>

          {article.description && (
            <p className="text-muted mt-2 line-clamp-2 text-sm leading-relaxed">
              {article.description}
            </p>
          )}

          {asking ? (
            <form
              className="mt-3 flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                move("hidden", String(data.get("reason") ?? ""));
              }}
            >
              <input
                name="reason"
                autoFocus
                placeholder="Why is this being hidden?"
                className="border-line bg-surface focus:border-fg/40 min-w-0 flex-1 rounded-full border px-3 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                className="border-line hover:border-fg/30 rounded-full border px-3 py-1.5 text-xs transition-colors"
              >
                Hide it
              </button>
              <button
                type="button"
                onClick={() => setAsking(false)}
                className="text-faint hover:text-fg text-xs transition-colors"
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {actions.map((action) => (
                <button
                  key={action}
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    action === "hidden" ? setAsking(true) : move(action)
                  }
                  className="border-line hover:border-fg/30 rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40"
                >
                  {LABELS[action]}
                </button>
              ))}

              {article.source_type === "original" && (
                <a
                  href={`/staff/newsroom/original/${article.id}`}
                  className="border-line hover:border-fg/30 rounded-full border px-3 py-1.5 text-xs transition-colors"
                >
                  Edit
                </a>
              )}

              {article.link && (
                <a
                  href={article.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-faint hover:text-fg ml-auto text-xs underline underline-offset-4 transition-colors"
                >
                  {article.source_type === "original"
                    ? "View"
                    : "Read at the publisher"}
                </a>
              )}
            </div>
          )}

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
