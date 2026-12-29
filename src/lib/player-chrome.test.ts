import { existsSync, readFileSync } from "node:fs";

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
  MP4,
  REEL,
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
      expect(label.x, key).toBeGreaterThan(0);
      expect(label.x + label.w, key).toBeLessThan(1);
      expect(label.y, key).toBeGreaterThan(0);
      expect(label.y + label.h, key).toBeLessThan(1);
      expect(label.w, key).toBeGreaterThan(0.5);
    }
  });

  it("keeps both reels inside the label window", () => {
    // A reel outside it would be drawn over the plastic, or clipped in
    // half by the artwork's box.
    for (const shell of SHELLS) {
      const { key, label, reelRadius, reelCover, aspect } = shell;
      const half = (reelRadius * reelCover) / 1;
      // The same circle measured against the shorter side covers more.
      const halfY = half / aspect;

      for (const reel of [shell.reelL, shell.reelR]) {
        expect(reel.cx - half, key).toBeGreaterThan(label.x);
        expect(reel.cx + half, key).toBeLessThan(label.x + label.w);
        expect(reel.cy - halfY, key).toBeGreaterThan(label.y);
        expect(reel.cy + halfY, key).toBeLessThan(label.y + label.h);
      }
    }
  });

  it("puts the left reel left of the right one", () => {
    for (const { key, reelL, reelR, reelRadius } of SHELLS) {
      expect(reelL.cx, key).toBeLessThan(reelR.cx);
      // And far enough apart not to overlap.
      expect(reelR.cx - reelL.cx, key).toBeGreaterThan(reelRadius * 2);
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
  it("agrees with the app about where the keys are", () => {
    // Taken from the app's KEY_GEO rather than measured again here: two
    // codebases quietly disagreeing about where a key is would be worse
    // than either being slightly off.
    expect(DECK.keys.map((k) => k.left)).toEqual([
      0.0424, 0.231, 0.4177, 0.604, 0.7879,
    ]);
    expect(DECK.keys.map((k) => k.label)).toEqual([
      "REW",
      "PLAY",
      "F.FWD",
      "BG",
      "SHARE",
    ]);
  });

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
    expect(actions).toEqual([
      "previous",
      "toggle",
      "next",
      "background",
      "share",
    ]);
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

  it("offers exactly the four the app has", () => {
    // Winamp lived here for a while and fell through to Default, which
    // is worse than not offering it.
    expect(SKINS.map((s) => s.key)).toEqual([
      "default",
      "vinyl",
      "cassette",
      "mp4",
    ]);
    expect(isSkin("winamp")).toBe(false);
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

describe("parity with the app", () => {
  it("picks the same cassette the app would", async () => {
    /*
     * `shellFor` is the app's `cassetteForTrack`, character for
     * character, so a track shows the same cassette on a phone and on
     * a desktop. The `>>> 0` is the part that matters: without it a
     * high-bit character gives a negative and the two disagree.
     */
    const theAppsHash = (id: string) => {
      let h = 0;
      for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
      return h;
    };

    const order = ["c90", "basf", "c60", "stereo"];
    expect(SHELLS.map((s) => s.key)).toEqual(order);

    for (const id of [
      "abc",
      "11111111-1111-4111-8111-111111111111",
      "ümlaut",
    ]) {
      expect(shellFor(id).key, id).toBe(order[theAppsHash(id) % order.length]);
    }
  });

  it("turns the record and the reels at the app's speeds", async () => {
    // A record that turns visibly faster on a desktop than on a phone
    // is the sort of thing you notice without being able to say why.
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/app/globals.css", "utf8");

    expect(css).toMatch(/\.spin-disc\s*{\s*animation: indeez-spin 9s/);
    expect(css).toMatch(/\.spin-reel\s*{\s*animation: indeez-spin 2\.6s/);
  });

  it("winds the tape the way the app does, not the way physics does", () => {
    // Linear, with the pack stopping just inside the window. The real
    // relation is a square root, and matching the app matters more:
    // two players disagreeing about how full a reel looks halfway
    // through a song is worse than both being slightly wrong.
    expect(REEL.hub).toBe(0.34);
    expect(REEL.pack).toBe(0.92);
  });
});

describe("the MP4", () => {
  it("ships the brushed texture it points at", () => {
    // 2.27MB of PNG in the app. Nobody should download that to see a
    // grain at 30% opacity.
    expect(existsSync(`public${MP4.texture}`)).toBe(true);
    expect(MP4.texture.endsWith(".webp")).toBe(true);
  });

  it("keeps the app's proportions and its forty five second turn", () => {
    expect(MP4.artworkWidth).toBe(0.44);
    expect(MP4.wheelWidth).toBe(0.62);
    expect(MP4.secondsPerRevolution).toBe(45);
    expect(MP4.tiltDegrees).toBe(24);
    expect(MP4.perspective).toBe(600);
  });

  it("leaves the screen and the wheel out of the theme", () => {
    /*
     * The body takes the profile's accent and nothing else does. A
     * themed screen under a themed wheel on a themed body is one
     * coloured shape; the colour needs something steady to be a
     * colour against.
     */
    const skin = readFileSync("src/app/player/skins/mp4-skin.tsx", "utf8");
    const wheel = readFileSync("src/app/player/skins/mp4-wheel.tsx", "utf8");

    // The body and the progress line take it; nothing else.
    expect(skin).toContain("backgroundColor: accent");
    expect(wheel).not.toContain("accent");
  });

  it("never claims to be the thing it is shaped like", () => {
    /*
     * Our own device. The form is fair game; the name and the marks
     * are not, so the name must not reach anything rendered.
     *
     * Comments are stripped first: the files explain the rule by
     * naming the thing, and a test that cannot tell prose from code
     * fails on its own documentation.
     */
    for (const path of [
      "src/app/player/skins/mp4-skin.tsx",
      "src/app/player/skins/mp4-wheel.tsx",
      "src/lib/player-chrome.ts",
    ]) {
      const code = readFileSync(path, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "")
        .toLowerCase();

      expect(code, path).not.toContain("ipod");
      expect(code, path).not.toContain("apple");
    }
  });
});
