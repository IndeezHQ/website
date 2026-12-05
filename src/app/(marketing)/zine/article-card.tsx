import Link from "next/link";

import { RemoteImage } from "@/components/remote-image";
import type { ZineFeedItem } from "@/lib/zine-feed";

/**
 * One article.
 *
 * Headline, publisher, date, a short excerpt and a link. Never the
 * publisher's body, which is not ours to show.
 *
 * An Indeez original links to its own page here on the site; everything
 * else links out and opens in a new tab, because sending a reader away from
 * the Zine to read one piece is how you lose them.
 */
export function ArticleCard({ item }: { item: ZineFeedItem }) {
  const isOriginal = item.source_type === "original";
  const inner = (
    <>
      <RemoteImage
        src={item.image_url}
        alt=""
        className="aspect-[16/10] w-full rounded-xl object-cover"
      />

      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-faint flex flex-wrap items-center gap-x-2 text-xs">
          {isOriginal ? (
            <span className="text-volt">Indeez original</span>
          ) : (
            <span>{item.publisher}</span>
          )}
          {item.published_at && <span>{formatDate(item.published_at)}</span>}
        </p>

        <h2 className="mt-2 text-lg leading-snug font-medium text-balance">
          {item.title}
        </h2>

        {item.description && (
          <p className="text-muted mt-2 line-clamp-3 text-sm leading-relaxed">
            {item.description}
          </p>
        )}

        <p className="text-faint group-hover:text-fg mt-4 text-xs transition-colors">
          {isOriginal ? "Read on Indeez" : `Read at ${item.publisher}`}
        </p>
      </div>
    </>
  );

  const className =
    "border-line-soft bg-surface/40 hover:border-fg/20 group flex flex-col rounded-2xl border p-4 transition-colors";

  return (
    <li className="flex">
      {isOriginal ? (
        <Link href={item.link} className={className}>
          {inner}
        </Link>
      ) : (
        <a
          href={item.link}
          target="_blank"
          rel="noreferrer"
          className={className}
        >
          {inner}
        </a>
      )}
    </li>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";

  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;

  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === new Date().getFullYear()
      ? {}
      : { year: "numeric" }),
  });
}
