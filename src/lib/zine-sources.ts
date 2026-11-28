import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import { NOT_DEPLOYED, RPC, type ZineSource } from "./zine";

/**
 * The publications the Zine pulls from.
 *
 * Server only, like the queue reader, because it holds a Supabase client.
 * The vocabulary it uses lives in `zine.ts`, which the client components
 * import.
 */

export type SourceList =
  | { ok: true; sources: ZineSource[] }
  | { ok: false; reason: "unconfigured" | "not_ready" | "failed" };

export async function getSources(): Promise<SourceList> {
  if (!isConfigured()) return { ok: false, reason: "unconfigured" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc(RPC.listSources);

  if (error) {
    if (error.code === NOT_DEPLOYED) return { ok: false, reason: "not_ready" };
    console.error("zine_list_sources failed:", error.message);
    return { ok: false, reason: "failed" };
  }

  const sources: ZineSource[] = (data ?? []).map(toSource);

  /*
   * Ordered here rather than relying on the RPC, because the useful order is
   * not alphabetical: anything failing or blocked wants looking at, so it
   * goes to the top. Everything else by name.
   */
  return {
    ok: true,
    sources: sources.sort((a, b) => {
      const trouble = (s: ZineSource) =>
        s.last_status === "error" ? 0 : s.last_status === "blocked" ? 1 : 2;
      return trouble(a) - trouble(b) || a.name.localeCompare(b.name);
    }),
  };
}

function toSource(row: Record<string, unknown>): ZineSource {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? "Untitled source"),
    country: asText(row.country),
    feed_url: asText(row.feed_url),
    kind: asText(row.kind),
    // Both default to the safer reading when the column is absent: a source
    // is not fetching, and is not publishing straight through, unless the
    // backend says so.
    enabled: row.enabled === true,
    auto_approve: row.auto_approve === true,
    last_fetched_at: asText(row.last_fetched_at),
    last_status: asText(row.last_status),
    last_error: asText(row.last_error),
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;
