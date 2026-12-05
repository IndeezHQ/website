import { describe, expect, it } from "vitest";

import {
  accentWash,
  DEFAULT_COLORS,
  HOSTED_FONTS,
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

  it("falls back to the system face for a font we may not host", () => {
    // Retrohouse, BlackDahlia, Bocklin and 28DaysLater are all rights
    // reserved. Live profiles use them; they get the default here, which
    // is expected rather than a fault.
    for (const font of [
      "Retrohouse",
      "BlackDahlia",
      "Bocklin",
      "28DaysLater",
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

describe("the fonts we actually serve", () => {
  it("hosts only licence-cleared faces", () => {
    for (const banned of [
      "Retrohouse",
      "28DaysLater",
      "BlackDahlia",
      "Bocklin",
    ]) {
      expect(HOSTED_FONTS).not.toHaveProperty(banned);
    }
  });

  it("has a file for every key, and every file is a real font", () => {
    for (const [key, file] of Object.entries(HOSTED_FONTS)) {
      expect(key).toMatch(/^[A-Za-z]+$/);
      expect(file).toMatch(/\.(otf|ttf)$/);
    }
  });
});
