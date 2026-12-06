import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  ARTWORK_PAGE,
  BACKGROUNDS,
  DECK,
  SHELLS,
  SKINS,
  VINYL,
  background,
  backgroundUrl,
  inPages,
  isSkin,
  shellFor,
} from "./player-chrome";

/**
 * The numbers the skins are drawn from.
 *
 * All of them were measured off the art rather than chosen, so the test
 * is whether they still describe the pictures: a reel drawn outside its
 * hole or a key drawn over a seam looks like broken art rather than a
 * wrong constant, which is a hard thing to go looking for.
 */

describe("the cassette shells", () => {
  it("ships every picture it references", () => {
    for (const shell of SHELLS) {
      expect(existsSync(`public${shell.src}`), shell.key).toBe(true);
    }
    expect(existsSync(`public${DECK.src}`)).toBe(true);
    expect(existsSync(`public${VINYL.src}`)).toBe(true);
  });

  it("keeps the label window inside the picture", () => {
    for (const { key, label } of SHELLS) {
      expect(label.left, key).toBeGreaterThan(0);
      expect(label.right, key).toBeLessThan(1);
      expect(label.top, key).toBeGreaterThan(0);
      expect(label.bottom, key).toBeLessThan(1);
      expect(label.right - label.left, key).toBeGreaterThan(0.5);
    }
  });

  it("keeps both reels inside the label window", () => {
    // A reel outside it would be drawn over the plastic, or clipped in
    // half by the artwork's box.
    for (const { key, label, reel, width, height } of SHELLS) {
      const half = reel.radius;
      // The vertical radius is the same circle measured against a
      // shorter side, so it covers more of it.
      const halfY = (reel.radius * width) / height;

      for (const x of [reel.leftX, reel.rightX]) {
        expect(x - half, key).toBeGreaterThan(label.left);
        expect(x + half, key).toBeLessThan(label.right);
      }
      expect(reel.y - halfY, key).toBeGreaterThan(label.top);
      expect(reel.y + halfY, key).toBeLessThan(label.bottom);
    }
  });

  it("puts the left reel left of the right one", () => {
    for (const { key, reel } of SHELLS) {
      expect(reel.leftX, key).toBeLessThan(reel.rightX);
      // And far enough apart not to overlap.
      expect(reel.rightX - reel.leftX, key).toBeGreaterThan(reel.radius * 2);
    }
  });

  it("gives a song the same cassette every time", () => {
    // Otherwise a track changes shell between sessions, which reads as
    // a bug in a way that a random shell never reads as variety.
    const song = "11111111-1111-4111-8111-111111111111";
    expect(shellFor(song).key).toBe(shellFor(song).key);
    expect(SHELLS).toContain(shellFor(song));
  });

  it("uses all four shells across a spread of songs", () => {
    const seen = new Set(
      Array.from({ length: 200 }, (_, n) => shellFor(`song-${n}`).key)
    );
    expect(seen.size).toBe(SHELLS.length);
  });
});

describe("the deck", () => {
  it("has five keys, in order and not overlapping", () => {
    expect(DECK.keys).toHaveLength(5);
    let previous = 0;
    for (const key of DECK.keys) {
      expect(key.left).toBeGreaterThanOrEqual(previous);
      expect(key.right).toBeGreaterThan(key.left);
      previous = key.right;
    }
    expect(previous).toBeLessThan(1);
  });

  it("gives every key something to do", () => {
    // A photograph of five keys with three of them dead is worse than
    // three keys: people press what looks pressable.
    const actions = DECK.keys.map((k) => k.action);
    expect(new Set(actions).size).toBe(actions.length);
    expect(actions).toContain("toggle");
    expect(actions).toContain("previous");
    expect(actions).toContain("next");
  });
});

describe("backgrounds", () => {
  it("builds a URL on the bucket the app uses", () => {
    expect(backgroundUrl("televisionBG.mp4")).toBe(
      "https://nltkjzyrfnfeegtzkaig.supabase.co/storage/v1/object/public/player-backgrounds/televisionBG.mp4"
    );
  });

  it("is nothing for a choice it does not have", () => {
    expect(background(null)).toBeNull();
    expect(background("not-a-background")).toBeNull();
    expect(background("television")?.label).toBe("Television");
  });

  it("names every file exactly once", () => {
    const files = BACKGROUNDS.map((b) => b.file);
    expect(new Set(files).size).toBe(files.length);
    expect(files.every((f) => f.endsWith(".mp4"))).toBe(true);
  });
});

describe("skins", () => {
  it("accepts only the ones that exist", () => {
    // A stored choice from a newer build must not render nothing.
    expect(isSkin("vinyl")).toBe(true);
    expect(isSkin("hologram")).toBe(false);
    expect(isSkin(null)).toBe(false);
  });

  it("starts on the one that needs no art", () => {
    expect(SKINS[0].key).toBe("default");
  });
});

describe("paging a long library", () => {
  it("splits at the ceiling the function accepts", () => {
    // Over five hundred ids in one call is a 400, not a short answer.
    const ids = Array.from({ length: 1200 }, (_, n) => `song-${n}`);
    const pages = inPages(ids, ARTWORK_PAGE);

    expect(pages.map((p) => p.length)).toEqual([500, 500, 200]);
    expect(pages.flat()).toEqual(ids);
  });

  it("is one page for a short one, and none for none", () => {
    expect(inPages([1, 2, 3], 500)).toEqual([[1, 2, 3]]);
    expect(inPages([], 500)).toEqual([]);
  });
});
