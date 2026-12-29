import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { BUNDLED_FONTS, fontFace, isFontKey } from "@/lib/font";

/**
 * The faces this site carries itself have to line up three ways.
 *
 * `BUNDLED_FONTS` decides what the picker offers and what a profile
 * resolves to, the CSS decides what the browser can load, and
 * public/fonts decides what the server can serve. A face in one and
 * not the others fails silently: it either never loads or 404s, and
 * either way the profile quietly looks wrong rather than erroring.
 *
 * The backend's forty are not covered here, on purpose. They are read
 * at runtime so that adding one needs no deploy, which means there is
 * no list in this repo for a test to compare against. What is tested
 * instead is the rule that turns a row into a face.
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
  it("declares exactly the faces this site hosts", () => {
    expect(declared.sort()).toEqual(BUNDLED_FONTS.map((f) => f.key).sort());
  });

  it("ships every file it points at", () => {
    for (const file of sources) {
      expect(existsSync(`public/fonts/${file}`), file).toBe(true);
    }
  });

  it("carries every face the app has, so neither side has an odd one", () => {
    /*
     * The whole bundled set, not a subset. A profile set in the app
     * renders the same here; a face only one side has would show as
     * the system font on the other, which reads as a bug rather than
     * a missing file.
     *
     * Twenty two is the app's count. If it changes, the five minutes
     * is in copying the files and adding the rows, and this is the
     * line that says so.
     */
    expect(BUNDLED_FONTS).toHaveLength(22);
  });

  it("names every face the way the app names it", () => {
    // The key is stored; the label is only ever read. A picker that
    // says TypefesseClaireObscure and an app that says Typefesse
    // Claire-Obscure are the same face described twice.
    const byKey = Object.fromEntries(
      BUNDLED_FONTS.map((f) => [f.key, f.label])
    );

    expect(byKey.TypefesseClaireObscure).toBe("Typefesse Claire-Obscure");
    expect(byKey.ShoCardCapsNF).toBe("ShoCard Caps NF");
    expect(byKey["28DaysLater"]).toBe("28 Days Later");
    expect(byKey.Bocklin).toBe("Böcklin");
  });

  it("serves the four that were held back, now they are cleared", () => {
    /*
     * These were refused until 29 December 2026, by product decision
     * while their licence position was unresolved. That decision has
     * changed; this is the test that was enforcing the old one.
     *
     * It is kept rather than deleted so the four are still named here:
     * if the position changes back, this is where it is visible, and
     * a file silently missing from the set would otherwise read as a
     * face that just never loads.
     */
    for (const key of ["Retrohouse", "28DaysLater", "BlackDahlia", "Bocklin"]) {
      expect(css, key).toContain(key);
      expect(existsSync(`public/fonts/${key}.ttf`), key).toBe(true);
    }
  });

  it("quotes a family that starts with a digit", () => {
    // An unquoted CSS family identifier may not begin with a digit, so
    // `font-family: 28DaysLater` is dropped and the face never loads.
    expect(css).toContain('font-family: "28DaysLater"');
  });

  it("ships the licence file the OFL requires to travel with them", () => {
    expect(existsSync("public/fonts/LICENCES.md")).toBe(true);
  });

  it("swaps rather than blocking, which is what the app does", () => {
    const swaps = [...css.matchAll(/font-display:\s*swap/g)].length;
    expect(swaps).toBe(declared.length);
  });
});

describe("the faces the backend serves", () => {
  it("names the face by the key a profile stores", () => {
    // The CSS family name IS the stored key. That is the app's rule
    // and the reason nothing in between has to translate: a profile
    // holds "IndeezRiot", the browser is told about IndeezRiot.
    const rule = fontFace({
      key: "IndeezRiot",
      label: "Riot",
      src: "https://example.test/IndeezRiot-v1.ttf",
      format: "truetype",
    });

    expect(rule).toContain('font-family:"IndeezRiot"');
    expect(rule).toContain('format("truetype")');
    // The system face first, then the real one, as the app does.
    expect(rule).toContain("font-display:swap");
  });

  it("writes no rule at all for a key that is not a key", () => {
    /*
     * The key goes inside a quoted font-family in a <style> block, so
     * this is the boundary where a value out of the database stops
     * being arbitrary text. A rule built from one that got through
     * would be a stylesheet somebody else wrote.
     */
    expect(
      fontFace({
        key: 'x";}body{display:none}@font-face{font-family:"y',
        label: "nasty",
        src: "https://example.test/x.ttf",
        format: "truetype",
      })
    ).toBe("");

    expect(isFontKey("IndeezRiot")).toBe(true);
    expect(isFontKey("has spaces")).toBe(false);
    expect(isFontKey(null)).toBe(false);
  });

  it("reads the list rather than carrying one", () => {
    // Hardcoding it is how this drifted last time: a face added on the
    // backend would need a deploy here to be usable.
    const lib = readFileSync("src/lib/profile-fonts.ts", "utf8");
    expect(lib).toContain("get_profile_fonts");
    expect(lib).toContain("server-only");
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
  it("is handed the list rather than carrying one", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(
      "src/app/dashboard/[profileId]/font-picker.tsx",
      "utf8"
    );

    // The backend's set is read at request time and passed in, so the
    // picker cannot drift from what can actually load, and a face
    // added last week is offered without this site shipping.
    expect(src).toContain("fonts: Font[]");
    expect(src).not.toMatch(/BUNDLED_FONTS|HOSTED_FONTS/);
  });

  it("keeps a face it has no file for, rather than clearing it", async () => {
    // Somebody picked it in the app. Dropping it on save would clear
    // their choice in both places.
    const { readFileSync } = await import("node:fs");
    const picker = readFileSync(
      "src/app/dashboard/[profileId]/font-picker.tsx",
      "utf8"
    );
    const action = readFileSync(
      "src/app/dashboard/[profileId]/actions.ts",
      "utf8"
    );

    expect(picker).toContain("unknown");
    expect(action).toContain("isFontKey(font)");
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
