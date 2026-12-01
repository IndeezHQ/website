/**
 * The Zine's article contract, shared with the mobile app and the backend.
 *
 * Field names are fixed by the backend's schema and RPCs, which own them.
 * Three codebases agree on this shape, so renaming anything here is a three
 * repo change, not a refactor. See ZINE_CONTRACT.md, above the three repos.
 *
 * Deliberately **not** `server-only`. The queue's buttons are a client
 * component and need the vocabulary, so the vocabulary cannot drag a
 * Supabase client into the browser bundle with it. Reading and writing lives
 * in `zine-queue.ts`, which is server only. The build catches it if these
 * two are ever merged back together.
 */

export type ArticleStatus = "pending" | "approved" | "hidden" | "featured";
export type ArticleSourceType = "feed" | "original";

/** Statuses an article can be moved to from the newsroom. */
export const QUEUE_ACTIONS = ["approved", "featured", "hidden"] as const;
export type QueueAction = (typeof QUEUE_ACTIONS)[number];

/** Only these reach the mobile app. */
export const PUBLIC_STATUSES: ArticleStatus[] = ["approved", "featured"];

/**
 * A row in the newsroom.
 *
 * There is no `body` field, and that is not an oversight. Some publisher
 * feeds include the full article text, and rendering it would be
 * republishing someone else's work. Feed cards carry a headline, a short
 * excerpt, a thumbnail and a link out, and the only way to read the piece is
 * to follow the link. Leaving `body` off the type means the rule cannot be
 * broken by a component that simply did not know about it.
 *
 * The database now agrees: a CHECK constraint stops a feed row carrying a
 * body at all, so the rule is held in both places. This type stops one being
 * rendered; the constraint stops one being stored. `zine_list_queue` does
 * return `body` now, for loading an original into the editor, and that is
 * read through `OriginalDraft` below rather than widened into this type.
 *
 * Note there is no `author` either. The schema has `author_user_id`, set
 * from `auth.uid()` by the RPC, and for an original the writer's display
 * name is carried in `publisher`, the same field a fed article uses for its
 * publication.
 */
export type QueueArticle = {
  id: string;
  source_type: ArticleSourceType;
  source_id: string | null;
  /** The publication this was ingested from, for feed articles. */
  source_name: string | null;
  /** The feed's own identifier for the item. Useful when chasing duplicates. */
  guid: string | null;
  title: string;
  description: string | null;
  image_url: string | null;
  link: string;
  /** Publication name, or for an original, the staff writer. */
  publisher: string | null;
  slug: string | null;
  status: ArticleStatus;
  published_at: string | null;
  /** The queue is ordered on this, not on published_at. See zine-queue.ts. */
  created_at: string | null;
};

/**
 * A publication the Zine pulls from.
 *
 * `auto_approve` is the lever that matters. It defaults on, per source, so
 * ingested articles go live immediately. When a publication starts posting
 * syndicated filler, turning it off here gates that one source without a
 * deploy and without touching the others.
 *
 * `enabled` is the blunter instrument: off means stop fetching at all.
 */
export type ZineSource = {
  id: string;
  name: string;
  country: string | null;
  feed_url: string | null;
  /** How it is parsed. The schema allows "rss" or "atom" and nothing else. */
  kind: string | null;
  enabled: boolean;
  auto_approve: boolean;
  last_fetched_at: string | null;
  /** ok, blocked or error. Null before the first fetch. */
  last_status: string | null;
  last_error: string | null;
};

/**
 * An original loaded for editing. The only shape that carries a body, which
 * is the point: everything else in the newsroom is deliberately unable to.
 */
export type OriginalDraft = {
  id: string;
  title: string;
  slug: string | null;
  description: string | null;
  image_url: string | null;
  /** The byline. Stored in `publisher`, as originals always have been. */
  publisher: string | null;
  status: ArticleStatus;
  body: string;
};

export const SOURCE_STATUS_LABEL: Record<string, string> = {
  ok: "Fetching",
  blocked: "Blocked",
  error: "Failing",
};

/**
 * A source nothing can fetch for us.
 *
 * There is no "manual" kind: the schema's check constraint allows only rss
 * and atom, and a publication that refuses robots is recorded by being
 * switched off. Under the Radar is the live example, 403ing every automated
 * request, and it is seeded disabled with the reason in its notes.
 */
export function isManualOnly(source: ZineSource): boolean {
  return source.last_status === "blocked" || !source.enabled;
}

/**
 * Everything the portal calls. All `zine_` prefixed so the surface groups
 * together in the schema; `app_stats` is shared with the dashboard.
 *
 * Writes go through these and only these. `authenticated` has no write grant
 * on the zine tables, by design: the RPCs are SECURITY DEFINER and are what
 * write `admin_action_log`, so a direct table write would be a moderation
 * decision with nobody's name against it.
 */
export const RPC = {
  isStaff: "is_staff",
  listQueue: "zine_list_queue",
  setStatus: "zine_set_status",
  upsertOriginal: "zine_upsert_original",
  listSources: "zine_list_sources",
  sourceUpsert: "zine_source_upsert",
  sourceSetEnabled: "zine_source_set_enabled",
  appStats: "app_stats",
} as const;

/** Keyset page size. The backend caps this at 200. */
export const PAGE_SIZE = 50;

/**
 * Errors the staff RPCs raise, turned into something a person can act on.
 * Anything not listed here is a bug rather than a refusal, and is logged.
 */
export const RPC_ERRORS: Record<string, string> = {
  not_authenticated: "Your session has expired. Sign in again.",
  not_staff: "That account is not staff.",
  invalid_status: "That is not a status an article can hold.",
  invalid_source_type: "That is not a source type.",
  article_not_found: "That article is no longer there. Try reloading.",
  title_required: "A title is needed.",
  slug_required: "A web address is needed.",
  original_not_found: "That original is no longer there.",
  source_not_found: "That source is no longer there.",
  invalid_kind: "That is not a kind of source.",
};

/** Postgres code for "no such function": the backend has not shipped it. */
export const NOT_DEPLOYED = "PGRST202";

export function explainRpcError(error: {
  code?: string;
  message?: string;
}): string {
  if (error.code === NOT_DEPLOYED) {
    return "The backend has not shipped this yet.";
  }
  // The raised errors arrive with their name in the message.
  for (const [name, text] of Object.entries(RPC_ERRORS)) {
    if (error.message?.includes(name)) return text;
  }
  return "Something went wrong. Try again.";
}
