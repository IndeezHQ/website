import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import type { Track } from "./track";

/**
 * The Discovery deck: songs this profile has not judged yet.
 *
 * Profile scoped like the rest of the player, and ranked by the server.
 * Nothing here filters or reorders what comes back: the ordering is the
 * recommendation, and second-guessing it on the client would quietly
 * undo whatever the backend is doing.
 *
 * The rows are the same shape as `get_liked_songs` minus `liked_at`, so
 * a card flows into the existing audio and artwork wiring untouched.
 *
 * An empty answer means caught up, not broken.
 */

/** One screenful of cards. The deck refills before it runs out. */
export const DECK_SIZE = 20;

export async function getDiscoveryFeed(
  profileId: string,
  exclude: string[] = [],
  limit: number = DECK_SIZE
): Promise<Track[]> {
  if (!isConfigured() || !profileId) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_discovery_feed", {
    p_profile_id: profileId,
    p_limit: limit,
    /*
     * What has already been on screen this session. The server excludes
     * anything reacted to, but a reaction and a refill can cross in
     * flight, and a card you have just judged coming straight back
     * reads as the feed being broken.
     */
    p_exclude: exclude,
  });

  if (error) {
    if (!/not_authenticated/.test(error.message)) {
      console.error("get_discovery_feed failed:", error.message);
    }
    return [];
  }

  return (data ?? []).map(toTrack).filter((t: Track) => t.songId && t.title);
}

function toTrack(row: Record<string, unknown>): Track {
  return {
    songId: String(row.song_id ?? ""),
    title: String(row.title ?? ""),
    artistName: String(row.artist_name ?? ""),
    artistProfileId: asText(row.artist_profile_id),
    artworkKey: asText(row.artwork_key),
    labelName: asText(row.label_name),
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;
