"use server";

import { getSongCard } from "@/lib/song";
import { createClient, isConfigured } from "@/lib/supabase/server";
import type { Streams } from "@/lib/track";

/**
 * Everything the player asks the server for.
 *
 * Three rules live here, and they are the reason this is a server action
 * rather than a fetch from the browser. One place to read, one place to
 * get wrong.
 *
 * **1. Never `songs-stream`.** That function writes a `play_events` row
 * every time it is called, so prefetching the next track or refreshing an
 * expired URL on it would inflate an artist's play count. The player uses
 * `songs-stream-batch`, which resolves URLs and records nothing.
 *
 * **2. The play is logged here instead**, by inserting the row ourselves,
 * once, when a track actually starts. The guard is in the browser because
 * only the browser knows whether audio began.
 *
 * **3. Authorisation is Postgres and the edge function**, not this file.
 * A server action is a public endpoint: anyone can post to it. The batch
 * function refuses without a session, the insert is subject to RLS, and
 * the checks below are argument hygiene rather than a gate.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The current track and a prefetch or two. Not a whole library. */
const MAX_BATCH = 10;

/**
 * Playable URLs for a handful of songs.
 *
 * Returns what it could resolve and says nothing about the rest: a song
 * taken down between loading the library and reaching it in the queue is
 * an ordinary thing, not an error worth throwing at somebody mid-listen.
 */
export async function resolveStreams(songIds: string[]): Promise<Streams> {
  const ids = [...new Set(songIds.filter((id) => UUID.test(id)))].slice(
    0,
    MAX_BATCH
  );
  const empty: Streams = { urls: [], expiresAt: 0 };
  if (!ids.length || !isConfigured()) return empty;

  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke(
    // Not "songs-stream". See rule 1 above.
    "songs-stream-batch",
    { body: { song_ids: ids } }
  );

  if (error) {
    console.error("songs-stream-batch failed:", error.message);
    return empty;
  }

  const rows = Array.isArray(data?.urls) ? data.urls : [];
  const seconds = Number(data?.expires_in);

  return {
    urls: rows
      .map((r: Record<string, unknown>) => ({
        songId: String(r?.song_id ?? ""),
        url: String(r?.url ?? ""),
      }))
      .filter((u: { songId: string; url: string }) => u.songId && u.url),
    /*
     * Five minutes at the time of writing, but read from the response
     * rather than assumed, and shaded by ten seconds so a URL is never
     * handed to the audio element in the instant before it dies.
     */
    expiresAt:
      Date.now() +
      (Number.isFinite(seconds) && seconds > 0 ? seconds - 10 : 0) * 1000,
  };
}

/**
 * One play, for one song that actually started.
 *
 * The browser decides when that is and guards against repeats; this only
 * refuses the obviously malformed. A failure is swallowed on purpose: a
 * play count that misses a row is a great deal better than music that
 * stops because a write failed.
 */
export async function logPlay(songId: string): Promise<void> {
  if (!UUID.test(songId) || !isConfigured()) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from("play_events")
    .insert({ user_id: user.id, song_id: songId });

  if (error) console.error("play_events insert failed:", error.message);
}

/**
 * Artwork for the song on screen, signed.
 *
 * `get_liked_songs` returns a storage key and nothing here can sign one,
 * so this goes the long way round through the share pages' `song-card`
 * function, which signs artwork server side already. One song at a time,
 * which is why the library list has no thumbnails yet.
 */
export async function getArtwork(songId: string): Promise<string | null> {
  if (!UUID.test(songId)) return null;
  const card = await getSongCard(songId);
  return card?.artworkUrl ?? null;
}
