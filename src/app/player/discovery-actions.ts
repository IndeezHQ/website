"use server";

import { getDiscoveryFeed } from "@/lib/discovery";
import { isReaction, type Reaction } from "@/lib/reaction";
import { createClient, isConfigured } from "@/lib/supabase/server";
import type { Track } from "@/lib/track";

/**
 * Reacting to a Discovery card, and refilling the deck.
 *
 * Authorisation is Postgres. Every one of these RPCs takes a profile id
 * and checks that the caller may act as it, so a server action being a
 * public endpoint does not matter: posting somebody else's profile id
 * gets you a refusal, not their feed.
 *
 * Reacting is the only thing that removes a song from discovery, and it
 * is permanent until undone. So the deck never reacts on your behalf:
 * skipping past a card with Next says nothing to the server, which is
 * what the gesture table means by next being a different thing from
 * dislike.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What has been on screen this session, so a refill cannot repeat it. */
const MAX_EXCLUDE = 500;

export async function refillDeck(
  profileId: string,
  exclude: string[]
): Promise<Track[]> {
  if (!UUID.test(profileId)) return [];

  return getDiscoveryFeed(
    profileId,
    exclude.filter((id) => UUID.test(id)).slice(-MAX_EXCLUDE)
  );
}

export type ReactResult = { ok: true } | { ok: false; error: string };

/**
 * Like, pass or save.
 *
 * `pass` is dislike. The enum has no `dislike` and no `skip`: both are
 * refused by the database, which is why the value is typed rather than
 * passed through as a string.
 */
export async function reactToSong(
  profileId: string,
  songId: string,
  reaction: Reaction
): Promise<ReactResult> {
  if (!UUID.test(profileId) || !UUID.test(songId) || !isReaction(reaction)) {
    return { ok: false, error: "That did not look right." };
  }
  if (!isConfigured()) return { ok: false, error: "Not connected." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("react_to_song", {
    p_profile_id: profileId,
    p_song_id: songId,
    p_reaction: reaction,
  });

  if (error) {
    console.error("react_to_song failed:", error.message);
    return { ok: false, error: "That did not save. Try again." };
  }

  return { ok: true };
}

/**
 * Take a like back, which lets the song turn up in discovery again.
 *
 * There is no equivalent for a pass. `dislike_saved_song` is a
 * different thing: it passes on something you had saved and takes it
 * out of the playlist it went to.
 */
export async function undoLike(
  profileId: string,
  songId: string
): Promise<ReactResult> {
  if (!UUID.test(profileId) || !UUID.test(songId)) {
    return { ok: false, error: "That did not look right." };
  }
  if (!isConfigured()) return { ok: false, error: "Not connected." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("unlike_song", {
    p_profile_id: profileId,
    p_song_id: songId,
  });

  if (error) {
    console.error("unlike_song failed:", error.message);
    return { ok: false, error: "Could not undo that." };
  }

  return { ok: true };
}
