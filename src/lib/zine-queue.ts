import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import {
  NOT_DEPLOYED,
  PAGE_SIZE,
  RPC,
  type ArticleSourceType,
  type ArticleStatus,
  type OriginalDraft,
  type QueueArticle,
} from "./zine";

/**
 * Reading the newsroom.
 *
 * Separate from `zine.ts` because that file is the shared vocabulary and is
 * imported by client components. This one holds a Supabase client and must
 * never reach the browser, which `server-only` enforces at build time.
 *
 * Queries run as the signed in user, so the staff gate is RLS, not this.
 */

export type QueuePage =
  | { ok: true; articles: QueueArticle[]; nextCursor: string | null }
  | { ok: false; reason: "unconfigured" | "not_ready" | "failed" };

export type ZineCounts = Record<ArticleStatus, number> | null;

/**
 * One page of the newsroom.
 *
 * Keyset paginated on `created_at DESC`, which is what the backend orders
 * on. Deliberately not `published_at`: this is a work queue, and a publisher
 * back-dating an item must not be able to bury it below the fold.
 */
export async function getQueue(options: {
  /** One or more statuses. Null or empty means every status. */
  statuses?: ArticleStatus[] | null;
  sourceType?: ArticleSourceType | null;
  cursor?: string | null;
}): Promise<QueuePage> {
  if (!isConfigured()) return { ok: false, reason: "unconfigured" };

  const statuses = options.statuses?.length ? options.statuses : null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc(RPC.listQueue, {
    /*
     * Both sent explicitly. `p_status` defaults to 'pending' in the RPC,
     * which is almost always empty now that sources auto approve, so
     * leaving it out would quietly show a blank page. `p_statuses` wins
     * when given, and null for both means everything.
     */
    p_status: null,
    p_statuses: statuses,
    p_source_type: options.sourceType ?? null,
    p_limit: PAGE_SIZE,
    p_cursor: options.cursor ?? null,
  });

  if (error) {
    if (error.code === NOT_DEPLOYED) return { ok: false, reason: "not_ready" };
    console.error("zine_list_queue failed:", error.message);
    return { ok: false, reason: "failed" };
  }

  const articles = (data ?? []).map(toQueueArticle);

  /*
   * A full page is assumed to have more behind it. Taking the last row's
   * created_at as the cursor can show one duplicate row if two share a
   * timestamp to the microsecond, which is a far better failure than the
   * alternative of skipping one.
   */
  const nextCursor =
    articles.length === PAGE_SIZE
      ? (articles[articles.length - 1].created_at ?? null)
      : null;

  return { ok: true, articles, nextCursor };
}

/**
 * Exact counts per status, for the tab labels.
 *
 * Not derived from the page above: that is capped at 50 rows, so counting it
 * would quietly report "50" forever and the number would look real.
 */
export async function getZineCounts(): Promise<ZineCounts> {
  if (!isConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc(RPC.appStats);
  if (error) return null;

  const zine = (data as { zine?: Record<string, unknown> } | null)?.zine;
  if (!zine) return null;

  const count = (v: unknown) => (typeof v === "number" && v >= 0 ? v : 0);
  return {
    pending: count(zine.pending),
    approved: count(zine.approved),
    featured: count(zine.featured),
    hidden: count(zine.hidden),
  };
}

/**
 * One original, loaded for editing.
 *
 * Goes through the queue RPC, which returns `body`, rather than reading the
 * table: `authenticated` can select only approved and featured rows, and a
 * draft an editor wants back may be neither.
 */
export async function getOriginalForEdit(
  id: string
): Promise<OriginalDraft | null> {
  if (!isConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc(RPC.listQueue, {
    p_status: null,
    p_statuses: null,
    p_source_type: "original",
    p_limit: PAGE_SIZE,
    p_cursor: null,
  });

  if (error) {
    console.error("zine_list_queue failed:", error.message);
    return null;
  }

  const row = (data ?? []).find(
    (r: Record<string, unknown>) => String(r.id ?? "") === id
  );
  if (!row) return null;

  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    slug: asText(row.slug),
    description: asText(row.description),
    image_url: asText(row.image_url),
    publisher: asText(row.publisher),
    status: isStatus(row.status) ? row.status : "pending",
    body: typeof row.body === "string" ? row.body : "",
  };
}

/**
 * Trusts the shape no further than it has to. The RPC is deployed separately
 * from this code and can drift, and a row with no title is not worth drawing.
 */
function toQueueArticle(row: Record<string, unknown>): QueueArticle {
  return {
    id: String(row.id ?? ""),
    source_type: row.source_type === "original" ? "original" : "feed",
    source_id: asText(row.source_id),
    source_name: asText(row.source_name),
    guid: asText(row.guid),
    title: String(row.title ?? ""),
    description: asText(row.description),
    image_url: asText(row.image_url),
    link: String(row.link ?? ""),
    publisher: asText(row.publisher),
    slug: asText(row.slug),
    status: isStatus(row.status) ? row.status : "pending",
    published_at: asText(row.published_at),
    created_at: asText(row.created_at),
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;

const isStatus = (v: unknown): v is ArticleStatus =>
  typeof v === "string" &&
  ["pending", "approved", "hidden", "featured"].includes(v);
