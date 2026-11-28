import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import { RPC, type ArticleStatus, type FeedArticle } from "./zine";

/**
 * Reading the newsroom queue.
 *
 * Separate from `zine.ts` because that file is the shared vocabulary and is
 * imported by client components. This one holds a Supabase client and must
 * never reach the browser, which `server-only` enforces at build time.
 *
 * Queries run as the signed in user, so the staff gate is RLS, not this.
 */

export type FeedQueue =
  | { ok: true; articles: FeedArticle[] }
  | { ok: false; reason: "unconfigured" | "not_ready" | "failed" };

/**
 * The newsroom queue.
 *
 * Distinguishes "the backend has not shipped this yet" from "it broke",
 * because during this build the first is expected and the second is not, and
 * an empty list would look identical for both.
 */
export async function getFeedQueue(): Promise<FeedQueue> {
  if (!isConfigured()) return { ok: false, reason: "unconfigured" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc(RPC.feedQueue);

  if (error) {
    if (error.code === "PGRST202") return { ok: false, reason: "not_ready" };
    console.error("zine feed queue failed:", error.message);
    return { ok: false, reason: "failed" };
  }

  return { ok: true, articles: (data ?? []).map(toFeedArticle) };
}

/**
 * Trusts the shape no further than it has to. The RPC is deployed
 * separately from this code and can drift, and a card with no title or no
 * link is not worth drawing.
 */
function toFeedArticle(row: Record<string, unknown>): FeedArticle {
  return {
    id: String(row.id ?? ""),
    source_type: "feed",
    title: String(row.title ?? ""),
    description: asText(row.description),
    image_url: asText(row.image_url),
    link: String(row.link ?? ""),
    publisher: asText(row.publisher),
    author: asText(row.author),
    published_at: asText(row.published_at),
    status: isStatus(row.status) ? row.status : "pending",
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;

const isStatus = (v: unknown): v is ArticleStatus =>
  typeof v === "string" &&
  ["pending", "approved", "hidden", "featured"].includes(v);
