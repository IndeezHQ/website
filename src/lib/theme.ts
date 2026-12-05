/**
 * A profile's own look, as the app renders it.
 *
 * `theme_config` arrives on the profile card and every part of it is
 * optional: a profile may set any subset, an empty object, or nothing at
 * all. Every gap takes the default below, which is what the app does.
 *
 * The keys are persisted verbatim in people's profiles and are a contract
 * with the app, so nothing here renames or normalises them. An unknown
 * value is ignored rather than corrected: a font nobody has heard of falls
 * back to the system face, an unknown pattern draws nothing. Guessing
 * would make the web show something the app does not.
 *
 * Client safe on purpose. The page is server rendered, but the shape and
 * the rules belong with the components that use them.
 */

export type ThemeColors = { text: string; accent: string; background: string };
export type ThemeOverlay = {
  pattern: string;
  color: string;
  scale: number;
  opacity: number;
};
export type PhotoShape = "circle" | "square" | "portrait" | "star";
export type ThemePhoto = { shape: PhotoShape; frame: string | null };

export type Theme = {
  colors: ThemeColors;
  /** A CSS font-family, or null for the system face. */
  font: string | null;
  overlay: ThemeOverlay | null;
  photo: ThemePhoto;
};

export const DEFAULT_COLORS: ThemeColors = {
  text: "#FFFFFF",
  accent: "#E84B8A",
  background: "#07070A",
};

/**
 * The fonts whose licences allow web hosting. The CSS family name is the
 * key itself, which is the app's rule.
 *
 * Retrohouse, 28DaysLater, BlackDahlia and Bocklin are deliberately absent:
 * all rights reserved, no web licence. Profiles using them get the system
 * face here until that is resolved, which is expected rather than a bug.
 */
export const HOSTED_FONTS: Record<string, string> = {
  Gulax: "Gulax.otf",
  LeMurmure: "LeMurmure.ttf",
  Ouroboros: "Ouroboros.otf",
  PicNic: "PicNic.otf",
  Pilowlava: "Pilowlava.otf",
  Trickster: "Trickster.ttf",
  Bianzhidai: "Bianzhidai.otf",
  ScratchedLetters: "ScratchedLetters.ttf",
  BasteleurBold: "BasteleurBold.ttf",
  BasteleurMoonlight: "BasteleurMoonlight.ttf",
  Mess: "Mess.otf",
  TypefessePleine: "TypefessePleine.otf",
  TypefesseClaireObscure: "TypefesseClaireObscure.otf",
};

const SHAPES: PhotoShape[] = ["circle", "square", "portrait", "star"];

/** The app's default tile, used when a profile set a pattern but no scale. */
const DEFAULT_SCALE = 160;

export function parseTheme(raw: unknown): Theme {
  const t = (raw ?? {}) as Record<string, unknown>;
  const colors = (t.colors ?? {}) as Record<string, unknown>;
  const photo = (t.photo ?? {}) as Record<string, unknown>;

  return {
    colors: {
      text: hex(colors.text) ?? DEFAULT_COLORS.text,
      accent: hex(colors.accent) ?? DEFAULT_COLORS.accent,
      background: hex(colors.background) ?? DEFAULT_COLORS.background,
    },
    // Only a font we can actually serve. An unknown key, "system", or null
    // all mean the system face: do not force one.
    font: typeof t.font === "string" && t.font in HOSTED_FONTS ? t.font : null,
    overlay: parseOverlay(t.overlay),
    photo: {
      shape: SHAPES.includes(photo.shape as PhotoShape)
        ? (photo.shape as PhotoShape)
        : "circle",
      frame:
        typeof photo.frame === "string" && photo.frame ? photo.frame : null,
    },
  };
}

function parseOverlay(raw: unknown): ThemeOverlay | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const pattern = typeof o.pattern === "string" ? o.pattern : null;
  if (!pattern) return null;

  return {
    pattern,
    color: hex(o.color) ?? DEFAULT_COLORS.accent,
    scale: positive(o.scale) ?? DEFAULT_SCALE,
    // 0 is a real choice and must survive; only a missing one defaults.
    opacity: clamp01(o.opacity) ?? 0.3,
  };
}

/**
 * Only a literal hex colour. Anything else goes in a `style` attribute and
 * then into the page, so this is the boundary where a value from the
 * database stops being arbitrary text.
 */
function hex(v: unknown): string | null {
  return typeof v === "string" && /^#[0-9a-fA-F]{3,8}$/.test(v.trim())
    ? v.trim()
    : null;
}

const positive = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;

const clamp01 = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(1, Math.max(0, v))
    : null;

/**
 * Black or white, whichever stays legible on a solid fill of `hex`.
 * Ported from the app so a pill reads the same in both places.
 */
export function readableTextOn(hexColor: string): string {
  const h = hexColor.replace("#", "");
  if (h.length < 6) return "#FFFFFF";
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6
    ? "#000000"
    : "#FFFFFF";
}

/** A roughly 18% wash of an accent, for soft pill backgrounds. */
export const accentWash = (hexColor: string) => `${hexColor}2E`;

/** How each shape clips the avatar, and the box it wants. */
export const SHAPE_STYLE: Record<
  PhotoShape,
  { className: string; aspect: string }
> = {
  circle: { className: "rounded-full", aspect: "1 / 1" },
  square: { className: "rounded-none", aspect: "1 / 1" },
  portrait: { className: "rounded-none", aspect: "3 / 4" },
  // A five point star, as a polygon in percentages so it scales.
  star: {
    className:
      "[clip-path:polygon(50%_0%,61%_35%,98%_35%,68%_57%,79%_91%,50%_70%,21%_91%,32%_57%,2%_35%,39%_35%)]",
    aspect: "1 / 1",
  },
};
