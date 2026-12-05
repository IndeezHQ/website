import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import { PAGE_SIZE, type ArticleSourceType } from "./zine";

/**
 * The public Zine feed, the same one the mobile app reads.
 *
 * `get_zine_feed` is granted to `anon`, so this needs no login. The column
 * names are a contract with a shipped mobile build, so they are taken as
 * they come rather than renamed on the way through.
 *
 * Note what is missing again: no `body`. Feed articles carry a headline, an
 * excerpt, a thumbnail and a link out, and the only way to read one is to
 * follow it to the publisher.
 */

export type ZineFeedItem = {
  id: string;
  source_type: ArticleSourceType;
  title: string;
  description: string | null;
  image_url: string | null;
  link: string;
  publisher: string | null;
  published_at: string | null;
  featured: boolean;
};

/** Fewer than the newsroom's 50: this is a reading page, not a work queue. */
export const FEED_PAGE = 24;

export type ZineFeed = {
  items: ZineFeedItem[];
  nextCursor: string | null;
};

export async function getZineFeed(cursor?: string | null): Promise<ZineFeed> {
  if (!isConfigured()) return { items: [], nextCursor: null };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_zine_feed", {
    p_limit: Math.min(FEED_PAGE, PAGE_SIZE),
    p_cursor: cursor ?? null,
  });

  if (error) {
    console.error("get_zine_feed failed:", error.message);
    return { items: [], nextCursor: null };
  }

  const items = (data ?? []).map(toItem).filter((i: ZineFeedItem) => i.title);

  /*
   * The cursor is the last item's published_at, which is what the RPC pages
   * on. Featured items are pinned to the first page and excluded from
   * later ones by the RPC itself, so paging cannot loop on them.
   */
  const last = items[items.length - 1];
  return {
    items,
    nextCursor:
      items.length === Math.min(FEED_PAGE, PAGE_SIZE)
        ? (last?.published_at ?? null)
        : null,
  };
}

function toItem(row: Record<string, unknown>): ZineFeedItem {
  return {
    id: String(row.id ?? ""),
    source_type: row.source_type === "original" ? "original" : "feed",
    title: String(row.title ?? ""),
    description: asText(row.description),
    image_url: asText(row.image_url),
    link: String(row.link ?? ""),
    publisher: asText(row.publisher),
    published_at: asText(row.published_at),
    featured: row.status === "featured",
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;
