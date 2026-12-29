import { describe, expect, it } from "vitest";

import { BUNDLED_FONTS } from "./font";
import {
  accentWash,
  DEFAULT_COLORS,
  parseTheme,
  readableTextOn,
  SHAPE_STYLE,
} from "./theme";

/**
 * A profile's own look.
 *
 * The keys here are persisted verbatim in people's profiles and shared
 * with the app, so most of these tests are about *not* being clever:
 * an unknown value is ignored rather than corrected, because guessing
 * would make the web show something the app does not.
 */

describe("parseTheme", () => {
  it("fills every gap with the app's default", () => {
    for (const nothing of [undefined, null, {}]) {
      expect(parseTheme(nothing)).toEqual({
        colors: DEFAULT_COLORS,
        font: null,
        overlay: null,
        photo: { shape: "circle", frame: null },
      });
    }
  });

  it("takes a profile exactly as it set it", () => {
    expect(
      parseTheme({
        colors: { text: "#BB8CFF", accent: "#FF6D00", background: "#07070A" },
        font: "Gulax",
        overlay: {
          pattern: "checkers",
          color: "#AC0601",
          scale: 160,
          opacity: 0.3,
        },
        photo: { shape: "square", frame: null },
      })
    ).toEqual({
      colors: { text: "#BB8CFF", accent: "#FF6D00", background: "#07070A" },
      font: "Gulax",
      overlay: {
        pattern: "checkers",
        color: "#AC0601",
        scale: 160,
        opacity: 0.3,
      },
      photo: { shape: "square", frame: null },
    });
  });

  it("keeps a key it does not recognise, rather than clearing it", () => {
    /*
     * There used to be an allow-list here, from when the site hosted a
     * fixed set of files. The faces come from the backend now and the
     * list grows without this build shipping, so anything checked here
     * would make a profile set in a face added last week render in the
     * system font until somebody deployed.
     *
     * Nothing is lost. If no @font-face was declared for the key the
     * browser cannot find it and falls to the system stack by itself,
     * which is what "an unknown key means the system font" asks for.
     */
    expect(parseTheme({ font: "IndeezRiot" }).font).toBe("IndeezRiot");
    expect(parseTheme({ font: "AddedLastWeek" }).font).toBe("AddedLastWeek");

    // Including the four the licences do not let us serve. The key
    // survives; the face simply never loads.
    for (const font of [
      "Retrohouse",
      "BlackDahlia",
      "Bocklin",
      "28DaysLater",
    ]) {
      expect(parseTheme({ font }).font).toBe(font);
    }
  });

  it("refuses anything that could break out of a CSS rule", () => {
    // The value lands inside a quoted font-family in a <style> block.
    for (const font of [
      'x";}body{display:none}@font-face{font-family:"y',
      "has spaces",
      'quote"inside',
      "a".repeat(65),
    ]) {
      expect(parseTheme({ font }).font).toBeNull();
    }
  });

  it("falls back for a font nobody has heard of, and for system", () => {
    expect(parseTheme({ font: "Comic Sans" }).font).toBeNull();
    expect(parseTheme({ font: "system" }).font).toBeNull();
    expect(parseTheme({ font: null }).font).toBeNull();
  });

  it("only lets a literal hex colour through", () => {
    // These land in a style attribute. This is the boundary where a value
    // out of the database stops being arbitrary text.
    for (const nasty of [
      "red; background: url(//evil)",
      "expression(alert(1))",
      "var(--something)",
      "#xyzxyz",
      42,
      {},
    ]) {
      expect(parseTheme({ colors: { accent: nasty } }).colors.accent).toBe(
        DEFAULT_COLORS.accent
      );
    }
  });

  it("accepts the hex shapes a colour picker produces", () => {
    for (const good of ["#fff", "#FFFFFF", "#ff00aa80"]) {
      expect(parseTheme({ colors: { text: good } }).colors.text).toBe(good);
    }
  });

  it("draws nothing when there is no pattern", () => {
    expect(parseTheme({ overlay: { color: "#fff" } }).overlay).toBeNull();
    expect(parseTheme({ overlay: {} }).overlay).toBeNull();
  });

  it("keeps a deliberate zero opacity rather than defaulting it", () => {
    // Someone who turned a pattern down to nothing meant it.
    expect(
      parseTheme({ overlay: { pattern: "stars", opacity: 0 } })?.overlay
    ).toMatchObject({ opacity: 0 });
  });

  it("clamps an opacity that could not be right", () => {
    expect(
      parseTheme({ overlay: { pattern: "stars", opacity: 4 } })?.overlay
    ).toMatchObject({ opacity: 1 });
  });

  it("uses the app's tile when a pattern has no scale", () => {
    expect(
      parseTheme({ overlay: { pattern: "stars" } })?.overlay
    ).toMatchObject({ scale: 160 });
  });

  it("refuses a shape it cannot clip", () => {
    expect(parseTheme({ photo: { shape: "hexagon" } }).photo.shape).toBe(
      "circle"
    );
  });

  it("keeps every shape the app offers", () => {
    for (const shape of ["circle", "square", "portrait", "star"]) {
      expect(parseTheme({ photo: { shape } }).photo.shape).toBe(shape);
      expect(SHAPE_STYLE[shape as keyof typeof SHAPE_STYLE]).toBeDefined();
    }
  });
});

describe("the helpers ported from the app", () => {
  it("picks text that stays legible on a fill", () => {
    expect(readableTextOn("#FFFFFF")).toBe("#000000");
    expect(readableTextOn("#07070A")).toBe("#FFFFFF");
    expect(readableTextOn("#E84B8A")).toBe("#FFFFFF");
    // Too short to judge, so assume dark.
    expect(readableTextOn("#fff")).toBe("#FFFFFF");
  });

  it("washes an accent to about 18 percent", () => {
    expect(accentWash("#E84B8A")).toBe("#E84B8A2E");
  });
});

describe("the faces this site carries itself", () => {
  it("carries the four that were held back on licence grounds", () => {
    // Cleared by product decision on 29 December 2026. See
    // public/fonts/LICENCES.md.
    for (const key of ["Retrohouse", "28DaysLater", "BlackDahlia", "Bocklin"]) {
      expect(BUNDLED_FONTS.map((f) => f.key)).toContain(key);
    }
  });

  it("points every one at a real font file on this site", () => {
    for (const font of BUNDLED_FONTS) {
      // 28DaysLater starts with a digit, which is why every family
      // name is quoted wherever it is written.
      expect(font.key).toMatch(/^[A-Za-z0-9]+$/);
      expect(font.src).toMatch(/^\/fonts\/[A-Za-z0-9]+\.(otf|ttf)$/);
      // The format hint lets a browser skip a download it cannot use,
      // so a wrong one silently drops the face.
      expect(font.format).toBe(
        font.src.endsWith(".otf") ? "opentype" : "truetype"
      );
    }
  });
});

describe("which header a profile gets", () => {
  /**
   * Not a style choice. A fan who has never uploaded a banner is the
   * common case, so the photo hero is the default path for most people
   * rather than an edge case, and getting this backwards would show a
   * grey band to almost everybody.
   */
  const pick = (type: string, bannerUrl: string | null) =>
    bannerUrl || type !== "fan" ? "banner" : "hero";

  it("gives every page the banner header, banner or not", () => {
    for (const type of ["artist", "label", "venue", "record_store"]) {
      expect(pick(type, null)).toBe("banner");
      expect(pick(type, "https://x/b.jpg")).toBe("banner");
    }
  });

  it("gives a fan with a banner the banner header", () => {
    expect(pick("fan", "https://x/b.jpg")).toBe("banner");
  });

  it("gives a fan with no banner the photo hero", () => {
    expect(pick("fan", null)).toBe("hero");
  });
});

describe("saving a theme the app owns", () => {
  /**
   * The web knows four keys of theme_config. The column belongs to the
   * app and may hold more. Replacing the blob with only what this
   * codebase understands would quietly delete the rest the first time
   * somebody edited their bio here, and nothing would report it.
   */
  const merge = (existing: Record<string, unknown>, mine: object) => ({
    ...existing,
    ...mine,
  });

  it("carries through a key the web has never heard of", () => {
    const stored = { colors: { text: "#fff" }, somethingNew: { a: 1 } };
    const saved = merge(stored, { colors: { text: "#000" }, font: null });

    expect(saved).toMatchObject({ somethingNew: { a: 1 } });
  });

  it("still replaces the keys it does own, outright", () => {
    // A partial would make turning a pattern off impossible.
    const stored = { overlay: { pattern: "stars", opacity: 0.4 } };
    const saved = merge(stored, { overlay: null });

    expect(saved.overlay).toBeNull();
  });
});
