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
    const engine = readFileSync("src/app/player/use-engine.tsx", "utf8");
    expect(engine).toContain("onPlaying:");
    expect(engine).toMatch(/logged\.current !== songId/);
  });
});

describe("the skins", () => {
  it("never own the audio element", () => {
    /*
     * A skin is chrome over a shared engine, which is the whole point of
     * having skins. One that rendered its own <audio> would stop the
     * music every time somebody tried a different look, and it would
     * look like a React bug rather than a design mistake.
     */
    const skins = sources("src/app/player/skins");
    expect(skins.length).toBeGreaterThan(2);

    for (const path of skins) {
      const text = readFileSync(path, "utf8");
      expect(text, path).not.toContain("<audio");
      expect(text, path).not.toContain("useRef<HTMLAudioElement>");
    }
  });

  it("resolve no URLs of their own", () => {
    // Everything that costs a round trip belongs to the engine, so a
    // skin cannot accidentally make one per swap.
    for (const path of sources("src/app/player/skins")) {
      const text = readFileSync(path, "utf8");
      expect(text, path).not.toMatch(/resolveStreams|resolveArtwork|logPlay/);
    }
  });
});

describe("the background video", () => {
  it("mutes the element itself, not only the prop", () => {
    /*
     * React sets `muted` as a DOM property and never reflects it to the
     * attribute, and the attribute is what a browser reads when it
     * decides whether a video may autoplay. Without the imperative set
     * the background loads, reports readyState 4, and sits on frame one
     * looking like a badly chosen still.
     *
     * Asserted on the source rather than on a render, because jsdom
     * does not model the autoplay rule: a test of the DOM passes either
     * way, which is how this got shipped once already.
     */
    const src = readFileSync("src/app/player/background-video.tsx", "utf8");
    expect(src).toMatch(/element\.muted = true/);
  });

  it("retries once the video can actually play", () => {
    // play() against a source that was only just set rejects with an
    // AbortError, and the catch then swallows the fact that nothing is
    // moving.
    const src = readFileSync("src/app/player/background-video.tsx", "utf8");
    expect(src).toContain('addEventListener("canplay"');
  });
});

describe("discovery", () => {
  it("never reacts to a song the person only skipped past", () => {
    /*
     * A reaction takes a song out of that profile's discovery for
     * good. Next turns the deck and says nothing. Wiring the two
     * together would burn through somebody's feed without them having
     * judged a single track, and the symptom is just "I ran out of
     * music", which nobody reports as a bug.
     *
     * The deck is the only thing allowed to react, and only from the
     * two verdict buttons.
     */
    const callers = files.filter(({ text }) => /reactToSong\s*\(/.test(text));

    expect(callers.map((c) => c.path).sort()).toEqual([
      "src/app/player/discovery-actions.ts",
      "src/app/player/discovery.tsx",
    ]);

    const controls = readFileSync(
      "src/app/player/discovery-controls.tsx",
      "utf8"
    );
    // The verdicts, and nothing that turns the deck.
    expect(controls).toContain('label="Like"');
    expect(controls).toContain('label="Dislike"');
    expect(controls).not.toMatch(/skip\(|goTo\(/);
  });

  it("calls the reaction a pass, which is what the enum has", () => {
    // 'dislike' and 'skip' are both refused by song_reaction, and the
    // failure is a 22P02 at the moment somebody presses the button.
    const deck = readFileSync("src/app/player/discovery.tsx", "utf8");
    expect(deck).toMatch(/"pass"/);
    expect(deck).not.toMatch(/"dislike"|"skip"/);
  });
});
