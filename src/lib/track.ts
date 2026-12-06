/**
 * A song in somebody's library.
 *
 * Deliberately **not** `server-only`: the player is a client component and
 * needs the shape. Fetching lives in `library.ts`. Same split as
 * identity/identities and zine/zine-queue, for the third time, because the
 * production build is the only thing that catches getting it wrong.
 *
 * Field names follow `get_liked_songs`, camel cased. `artworkKey` is a
 * storage key and not a URL: nothing here can sign one yet, so it is
 * carried rather than rendered. See `library.ts`.
 */
export type Track = {
  songId: string;
  title: string;
  artistName: string;
  artistProfileId: string | null;
  artworkKey: string | null;
  labelName: string | null;
};

/** What `songs-stream-batch` hands back, once per song it could resolve. */
export type StreamUrl = { songId: string; url: string };

/**
 * A batch of playable URLs and the moment they stop working.
 *
 * `expiresAt` is absolute rather than a duration, because it is held in
 * browser state across track changes and a duration would have to be
 * re-based every time it was read.
 */
export type Streams = { urls: StreamUrl[]; expiresAt: number };
