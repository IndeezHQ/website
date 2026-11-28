import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import { RPC, type ArticleStatus } from "./zine";

/**
 * The staff dashboard's numbers, all from one `app_stats()` call.
 *
 * One round trip for the whole dashboard, including the newsroom's tab
 * counts, because they are counts over the same tables and asking twice
 * would let the two disagree on screen.
 *
 * `shares` reads zero until the mobile app starts calling `record_share`.
 * That zero is a real measurement, not a placeholder, and the tile says so:
 * a number that is true and uninteresting is worth more than a dash.
 */

export type Trend = { total: number; last7d: number; last30d: number };

export type AppStats = {
  users: Trend;
  songs: Trend;
  plays: Trend;
  shares: Trend;
  zine: Record<ArticleStatus, number>;
};

export async function getAppStats(): Promise<AppStats | null> {
  if (!isConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc(RPC.appStats);

  if (error) {
    // not_staff and not_authenticated are the gate doing its job, not news.
    if (!/not_staff|not_authenticated/.test(error.message)) {
      console.error("app_stats failed:", error.message);
    }
    return null;
  }

  const raw = data as Record<string, unknown> | null;
  if (!raw) return null;

  return {
    users: trend(raw.users),
    songs: trend(raw.songs),
    plays: trend(raw.plays),
    shares: trend(raw.shares),
    zine: {
      pending: count((raw.zine as Record<string, unknown>)?.pending),
      approved: count((raw.zine as Record<string, unknown>)?.approved),
      featured: count((raw.zine as Record<string, unknown>)?.featured),
      hidden: count((raw.zine as Record<string, unknown>)?.hidden),
    },
  };
}

/** Postgres counts arrive as numbers, but a drifting RPC could send text. */
const count = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : 0;
};

function trend(v: unknown): Trend {
  const o = (v ?? {}) as Record<string, unknown>;
  return {
    total: count(o.total),
    last7d: count(o.last_7d),
    last30d: count(o.last_30d),
  };
}

/** 1 234, not 1234. Four figures is where a number stops being scannable. */
export function formatCount(n: number): string {
  return n.toLocaleString("en-GB");
}
