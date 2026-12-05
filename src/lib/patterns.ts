import "server-only";

import data from "@/data/profile-patterns.json";

/**
 * The background pattern tiles, shared byte for byte with the app.
 *
 * Server only, and deliberately. The file is 392KB because the animal
 * prints are large traced paths, and a page needs exactly one of them.
 * Importing it anywhere a client component can reach would put all
 * eighteen in the browser bundle to draw one.
 *
 * Each pattern is a single path `d` in a 100x100 viewBox carrying no
 * colour of its own: the colour, opacity and tile size come from the
 * profile's `overlay`.
 */

type PatternFile = {
  TILE: number;
  PATTERN_VIEWBOX: string;
  patterns: { key: string; label: string; d: string }[];
};

const file = data as PatternFile;

export const PATTERN_VIEWBOX = file.PATTERN_VIEWBOX;

const byKey = new Map(file.patterns.map((p) => [p.key, p.d]));

/** Null for a key we do not have, which draws nothing, as the app does. */
export function patternPath(key: string): string | null {
  return byKey.get(key) ?? null;
}

export const PATTERN_KEYS = [...byKey.keys()];
