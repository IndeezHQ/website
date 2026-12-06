import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { HOSTED_FONTS } from "@/lib/theme";

/**
 * The three places a profile's look is described have to agree.
 *
 * The allow-list in theme.ts decides what a profile may ask for, the CSS
 * decides what the browser can load, and public/fonts decides what the
 * server can serve. A face in one and not the others fails silently: it
 * either never loads or 404s, and either way the profile quietly looks
 * wrong rather than erroring.
 */

/*
 * Comments stripped first. The file's header names the unlicensed faces in
 * order to explain why they are absent, and a test that cannot tell prose
 * from a rule would fail on its own documentation.
 */
const css = readFileSync("src/app/profile-fonts.css", "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);
const declared = [...css.matchAll(/font-family:\s*"([^"]+)"/g)].map(
  (m) => m[1]
);
const sources = [...css.matchAll(/url\("\/fonts\/([^"]+)"\)/g)].map(
  (m) => m[1]
);

describe("fonts", () => {
  it("declares exactly the faces a profile may ask for", () => {
    expect(declared.sort()).toEqual(Object.keys(HOSTED_FONTS).sort());
  });

  it("ships every file it points at", () => {
    for (const file of sources) {
      expect(existsSync(`public/fonts/${file}`), file).toBe(true);
    }
  });

  it("never hosts a face without a web licence", () => {
    // All rights reserved, no web embedding. Hosting one would be the
    // kind of mistake that is invisible until somebody's lawyer writes.
    for (const banned of [
      "Retrohouse",
      "28DaysLater",
      "BlackDahlia",
      "Bocklin",
    ]) {
      expect(css).not.toContain(banned);
      expect(existsSync(`public/fonts/${banned}.ttf`)).toBe(false);
      expect(existsSync(`public/fonts/${banned}.otf`)).toBe(false);
    }
  });

  it("ships the licence file the OFL requires to travel with them", () => {
    expect(existsSync("public/fonts/LICENCES.md")).toBe(true);
  });

  it("swaps rather than blocking, which is what the app does", () => {
    const swaps = [...css.matchAll(/font-display:\s*swap/g)].length;
    expect(swaps).toBe(declared.length);
  });
});

describe("patterns", () => {
  it("carries every tile the app offers, byte for byte", async () => {
    const { PATTERN_KEYS, patternPath, PATTERN_VIEWBOX } =
      await import("@/lib/patterns");

    expect(PATTERN_VIEWBOX).toBe("0 0 100 100");
    // The five geometric tiles plus the animal prints.
    for (const key of ["polka-dots", "checkers", "brick", "stripes", "stars"]) {
      expect(PATTERN_KEYS).toContain(key);
      expect(patternPath(key)).toBeTruthy();
    }
    expect(PATTERN_KEYS.length).toBe(18);
  });

  it("draws nothing for a key it does not have", async () => {
    // Same as the app. Inventing a tile would show something the app
    // does not.
    const { patternPath } = await import("@/lib/patterns");
    expect(patternPath("not-a-pattern")).toBeNull();
  });

  it("holds shapes only, with no colour of its own", async () => {
    // The colour comes from the profile's overlay. A fill baked into the
    // path would ignore what somebody chose.
    const { patternPath } = await import("@/lib/patterns");
    for (const key of ["checkers", "stars", "leopard"]) {
      expect(patternPath(key)).not.toMatch(/fill=|stroke=/);
    }
  });
});

describe("the pattern picker", () => {
  it("offers exactly the tiles that can actually be drawn", async () => {
    // A key offered in the editor and missing from the path file would be
    // saved, sync to the app, and then draw nothing in either place.
    const { PATTERN_CHOICES } = await import("@/lib/pattern-keys");
    const { PATTERN_KEYS } = await import("@/lib/patterns");

    expect(PATTERN_CHOICES.map((p) => p.key).sort()).toEqual(
      [...PATTERN_KEYS].sort()
    );
  });

  it("keeps the heavy paths out of the picker's module", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync("src/lib/pattern-keys.ts", "utf8");
    // Names and labels only. The eighteen paths are 392KB.
    expect(src.length).toBeLessThan(4000);
    expect(src).not.toContain("server-only");
  });
});

describe("the font picker", () => {
  it("offers every face we serve, plus the system default", async () => {
    const { readFileSync } = await import("node:fs");
    const { HOSTED_FONTS } = await import("@/lib/theme");
    const src = readFileSync(
      "src/app/dashboard/[profileId]/font-picker.tsx",
      "utf8"
    );

    // Built from the same object the renderer and the CSS come from, so
    // the picker cannot drift from what can actually load.
    expect(src).toContain("Object.keys(HOSTED_FONTS)");
    expect(Object.keys(HOSTED_FONTS).length).toBe(13);
  });

  it("does not use a native select, which cannot show a typeface", async () => {
    // Safari ignores font-family on an option outright. A dropdown here
    // would be thirteen identical grey words.
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(
      "src/app/dashboard/[profileId]/font-picker.tsx",
      "utf8"
    );

    expect(src).not.toContain("<select");
    expect(src).toContain('type="radio"');
    // Hidden, not removed: it is still the thing a keyboard drives.
    expect(src).toContain("sr-only");
  });
});

describe("frames", () => {
  it("carries every frame the app offers, with its aperture", async () => {
    const { FRAMES } = await import("@/lib/frames");
    const manifest = JSON.parse(
      readFileSync("src/data/profile-frames.json", "utf8")
    );

    // The manifest is what the app sent. Drifting from it means a photo
    // sits in the wrong hole, which looks like a bug in the art.
    expect(FRAMES.length).toBe(manifest.count);
    expect(FRAMES.map((f) => f.key)).toEqual(
      manifest.frames.map((f: { key: string }) => f.key)
    );

    for (const f of FRAMES) {
      const row = manifest.frames.find((m: { key: string }) => m.key === f.key);
      expect(f.shape, f.key).toBe(row.pairsWithShape);
      expect(f.aperture, f.key).toEqual(row.aperture_fractions);
    }
  });

  it("serves the file for every frame it offers", async () => {
    const { FRAMES, framePath } = await import("@/lib/frames");
    for (const f of FRAMES) {
      expect(existsSync(`public${framePath(f.key)}`), f.key).toBe(true);
    }
  });

  it("draws nothing for a key it does not have", async () => {
    // A profile made on a newer app build. Plain, never broken.
    const { frame, frameFor } = await import("@/lib/frames");
    expect(frame("not-a-frame")).toBeNull();
    expect(frame(null)).toBeNull();
    expect(frameFor("not-a-frame", "circle")).toBeNull();
  });

  it("refuses a frame cut for a different shape", async () => {
    // A circle frame over a portrait photo would show the photo's
    // corners through a round hole.
    const { frameFor, framesForShape } = await import("@/lib/frames");

    expect(frameFor("circle-noir", "circle")).not.toBeNull();
    expect(frameFor("circle-noir", "portrait")).toBeNull();
    expect(frameFor("portrait-deco", "circle")).toBeNull();
    // The app has no frames for these two, so neither do we.
    expect(framesForShape("square")).toEqual([]);
    expect(framesForShape("star")).toEqual([]);
  });

  it("keeps the apertures inside the canvas they are cut from", async () => {
    const { FRAMES } = await import("@/lib/frames");
    for (const { key, aperture: a } of FRAMES) {
      expect(a.centerX - a.width / 2, key).toBeGreaterThan(0);
      expect(a.centerX + a.width / 2, key).toBeLessThan(1);
      expect(a.centerY - a.height / 2, key).toBeGreaterThan(0);
      expect(a.centerY + a.height / 2, key).toBeLessThan(1);
    }
  });
});

describe("the frame picker", () => {
  it("keeps a key it cannot draw rather than clearing it", async () => {
    // The app ships frames before the art reaches the website. Dropping
    // one on save would clear somebody's choice in both places.
    const src = readFileSync(
      "src/app/dashboard/[profileId]/frame-picker.tsx",
      "utf8"
    );
    expect(src).toContain("unknown");

    const action = readFileSync(
      "src/app/dashboard/[profileId]/actions.ts",
      "utf8"
    );
    expect(action).toContain("readFrame");
    // Not checked against our own list, on purpose.
    expect(action).not.toMatch(/FRAMES\.|framesForShape/);
  });
});
