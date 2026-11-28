/**
 * The Zine's article contract, shared with the mobile app and the backend.
 *
 * Field names are fixed by the spec (§4) and are the same for a fed article
 * and an original. Three codebases agree on this shape, so renaming anything
 * here is a three repo change, not a refactor. See ZINE_CONTRACT.md, above
 * the three repos, for what has been agreed and what is still a proposal.
 *
 * Deliberately **not** `server-only`. The queue's buttons are a client
 * component and need the vocabulary, so the vocabulary cannot drag a
 * Supabase client into the browser bundle with it. Reading and writing lives
 * in `zine-queue.ts`, which is server only. The build catches it if these
 * two are ever merged back together.
 */

export type ArticleStatus = "pending" | "approved" | "hidden" | "featured";
export type ArticleSourceType = "feed" | "original";

/** Statuses a feed article can be moved to from the queue. */
export const QUEUE_ACTIONS = ["approved", "featured", "hidden"] as const;
export type QueueAction = (typeof QUEUE_ACTIONS)[number];

/** Only these reach the mobile app. */
export const PUBLIC_STATUSES: ArticleStatus[] = ["approved", "featured"];

/**
 * A feed article, as the newsroom queue sees it.
 *
 * There is no `body` field, and that is not an oversight. Some publisher
 * feeds include the full article text, and rendering it would be
 * republishing someone else's work. Feed cards carry a headline, a short
 * excerpt, a thumbnail and a link out, and the only way to read the piece is
 * to follow the link. Leaving `body` off the type means the rule cannot be
 * broken by a component that simply did not know about it.
 */
export type FeedArticle = {
  id: string;
  source_type: "feed";
  title: string;
  description: string | null;
  image_url: string | null;
  /** The publisher's own page. Always external for a feed article. */
  link: string;
  publisher: string | null;
  author: string | null;
  published_at: string | null;
  status: ArticleStatus;
};

/**
 * Named here rather than inline so that aligning with the backend is one
 * line. The spec names `set_article_status` exactly; the queue reader is
 * described but not named, so this is the website's proposal.
 */
export const RPC = {
  feedQueue: "get_zine_feed_queue",
  setStatus: "set_article_status",
  upsertOriginal: "upsert_original_article",
} as const;
