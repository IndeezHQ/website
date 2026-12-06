import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import type { Track } from "./track";

/**
 * The songs somebody has saved, which is what the web player plays.
 *
 * `get_liked_songs` takes a **profile** id, not a user id: likes belong to
 * the identity that made them, so somebody's fan profile and the label
 * they run have separate libraries. The caller passes the active one.
 *
 * `get_saved_tracks(p_user_id)` is the older one and is being retired.
 * Do not reach for it.
 *
 * Artwork comes back as a storage key. The audio bucket is presigned by an
 * edge function and the artwork bucket is not exposed to us at all, so a
 * key is the end of the line here: the player signs the one song it is
 * playing through `song-card`, which already does this for share pages.
 * A signed URL on this RPC would let the list show thumbnails and is
 * worth asking for.
 */
export async function getLibrary(profileId: string): Promise<Track[]> {
  if (!isConfigured() || !profileId) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_liked_songs", {
    p_profile_id: profileId,
  });

  if (error) {
    // An expired session is the ordinary way to arrive here, and the page
    // above redirects for it. Anything else is worth seeing in the log.
    if (!/not_authenticated/.test(error.message)) {
      console.error("get_liked_songs failed:", error.message);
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
