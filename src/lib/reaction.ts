/**
 * What a profile can say about a song in Discovery.
 *
 * Three values, and only three: `song_reaction` is a Postgres enum and
 * anything else is a 22P02 at runtime. Checked against production
 * rather than taken from the brief, because the obvious word for the
 * middle one is the one that does not work.
 *
 * In particular **dislike is `pass`**. `'dislike'` and `'skip'` are both
 * rejected by the database. The type exists so that is a compile error
 * here instead of a failed write in front of somebody.
 *
 * Any reaction takes the song out of that profile's future discovery,
 * server side, so there is no seen-list to keep beyond the session.
 *
 * Client safe: the deck's buttons need the vocabulary.
 */
export const REACTIONS = ["like", "pass", "save"] as const;

export type Reaction = (typeof REACTIONS)[number];

export const isReaction = (v: unknown): v is Reaction =>
  REACTIONS.includes(v as Reaction);
