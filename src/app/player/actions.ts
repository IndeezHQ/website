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
const MAX_STREAMS = 10;

/**
 * Both batch functions, which answer in the same shape on purpose.
 *
 * Returns what it could resolve and says nothing about the rest. Neither
 * function promises one row per id: a song the caller may not see, or one
 * with no cover of its own, is simply absent. Map by id, never by index.
 */
async function batch(
  name: "songs-stream-batch",
  songIds: string[],
  limit: number
): Promise<Streams> {
  const ids = [...new Set(songIds.filter((id) => UUID.test(id)))].slice(
    0,
    limit
  );
  const empty: Streams = { urls: [], expiresAt: 0 };
  if (!ids.length || !isConfigured()) return empty;

  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke(name, {
    body: { song_ids: ids },
  });

  if (error) {
    console.error(`${name} failed:`, error.message);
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
     * Read from the response rather than assumed, and shaded by ten
     * seconds so a URL is never handed over in the instant before it
     * dies. Five minutes for audio, an hour for artwork.
     */
    expiresAt:
      Date.now() +
      (Number.isFinite(seconds) && seconds > 0 ? seconds - 10 : 0) * 1000,
  };
}

/** Playable URLs. Never through the function that logs a play. */
export async function resolveStreams(songIds: string[]): Promise<Streams> {
  return batch("songs-stream-batch", songIds, MAX_STREAMS);
}

/**
 * Cover art for one song, full size.
 *
 * Through `song-card`, which signs the original upload, and not
 * through `songs-artwork-batch`, which is a batch and would be the
 * better call but renders every cover at 160 square. The player draws
 * one piece of artwork at about 380 CSS pixels, so a 160 thumbnail is
 * visibly soft on any screen and badly soft on a dense one.
 *
 * One song at a time is affordable because there is only ever one on
 * screen: the player shows the track it is playing, not a list. The
 * engine asks for the next one as well so it is there before you reach
 * it. Swap this back to the batch the day it can be asked for a size.
 */
export async function getArtwork(songId: string): Promise<string | null> {
  if (!UUID.test(songId)) return null;
  const card = await getSongCard(songId);
  return card?.artworkUrl ?? null;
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
