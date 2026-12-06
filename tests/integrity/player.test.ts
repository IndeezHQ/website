import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The one rule the player cannot be allowed to break.
 *
 * `songs-stream` writes a row to `play_events` every time it is called.
 * The player resolves a URL on every track change, on every prefetch, and
 * again whenever a five minute signature expires mid-queue, so reaching
 * for it would inflate artists' play counts by a multiple nobody could
 * reconstruct afterwards.
 *
 * `songs-stream-batch` does the same job and records nothing. The play is
 * logged separately, once, when audio actually starts.
 *
 * Nothing about the symptom points at the cause, which is why this is a
 * grep across the whole of src rather than a unit test next to the call.
 */

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/*
 * Comments stripped first, and tests left out. This file and the ones
 * next to the player both name `songs-stream` in order to explain why it
 * is not used, and a rule that cannot tell prose from code would fail on
 * its own documentation.
 */
const files = sources("src")
  .filter((path) => !/\.test\.tsx?$/.test(path))
  .map((path) => ({
    path,
    text: readFileSync(path, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, ""),
  }));

describe("resolving a stream", () => {
  it("never calls the function that logs a play", () => {
    const offenders = files.filter(({ text }) =>
      /["'`]songs-stream["'`]/.test(text)
    );

    expect(
      offenders.map((o) => o.path),
      "songs-stream records a play on every call. Use songs-stream-batch."
    ).toEqual([]);
  });

  it("asks for the batch functions from exactly one place", () => {
    // One place to audit, and one place to get wrong. Artwork is in the
    // same file for the same reason: it is the other thing that must not
    // be allowed to drift onto a logging endpoint.
    for (const name of ["songs-stream-batch", "songs-artwork-batch"]) {
      const callers = files.filter(({ text }) => text.includes(name));
      expect(
        callers.map((c) => c.path),
        name
      ).toEqual(["src/app/player/actions.ts"]);
    }
  });
});

describe("logging a play", () => {
  it("writes play_events from the player's actions and nowhere else", () => {
    const writers = files.filter(({ text }) =>
      /from\("play_events"\)/.test(text)
    );

    expect(writers.map((w) => w.path)).toEqual(["src/app/player/actions.ts"]);
  });

  it("is driven by audio starting, not by a click", () => {
    // onPlay fires on the intent to play. onPlaying fires when sound is
    // coming out, which is the only thing a play count can honestly mean.
    const player = readFileSync("src/app/player/player.tsx", "utf8");
    expect(player).toContain("onPlaying=");
    expect(player).toMatch(/logged\.current !== songId/);
  });
});
