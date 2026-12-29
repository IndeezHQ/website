/**
 * A face a profile can be set in.
 *
 * Deliberately **not** `server-only`: the picker is a client component
 * and needs the shape and the URL rule. Fetching the manifest lives in
 * `profile-fonts.ts`.
 *
 * The CSS family name **is the stored key**. That is the app's rule and
 * it is what makes any of this work: a profile stores `"IndeezRiot"`,
 * the browser is told about a face called `IndeezRiot`, and nothing in
 * between has to translate.
 */

export type Font = {
  /** The value in `theme_config.font`. Never changes. */
  key: string;
  /** For the picker. May change at any time; display only. */
  label: string;
  /** Where the browser fetches it. */
  src: string;
  format: "truetype" | "opentype";
};

const BUCKET =
  "https://nltkjzyrfnfeegtzkaig.supabase.co/storage/v1/object/public/profile-fonts";

/**
 * A revised face gets a new `storage_key` and the row repoints, so a
 * file is never overwritten and this URL is safe to cache for ever.
 * The bucket says so itself: a year, immutable.
 */
export const remoteFontUrl = (storageKey: string) =>
  `${BUCKET}/${encodeURIComponent(storageKey)}`;

/**
 * Only a key shaped like a key.
 *
 * The value lands inside a quoted `font-family` in a `<style>` block,
 * so this is the boundary where something out of the database stops
 * being arbitrary text. Letters, digits, dash and underscore cannot
 * close the quote or the rule.
 */
const KEY = /^[A-Za-z0-9_-]{1,64}$/;

export const isFontKey = (v: unknown): v is string =>
  typeof v === "string" && KEY.test(v);

/**
 * One `@font-face`, or nothing for a key we cannot serve.
 *
 * `font-display: swap` matches the app: the system face shows first
 * and the real one replaces it, rather than holding the text back.
 */
export function fontFace(font: Font): string {
  if (!isFontKey(font.key)) return "";

  return `@font-face{font-family:"${font.key}";src:url("${font.src}") format("${font.format}");font-display:swap}`;
}

export const fontFaces = (fonts: Font[]) => fonts.map(fontFace).join("");

/**
 * What to put in a `font-family`, given a profile's stored key.
 *
 * An unknown key is still named. That is on purpose and it is why
 * nothing here needs an allow-list: if no `@font-face` was declared
 * for it, the browser cannot find it and falls through to the system
 * stack by itself, which is exactly what the app does with a font it
 * does not have.
 */
export function fontFamily(key: string | null): string | undefined {
  return isFontKey(key) ? `"${key}", var(--font-sans)` : undefined;
}

/**
 * The faces this site carries itself.
 *
 * These ship inside the app and have no backend row, so the website
 * hosts the file itself or the key falls through to the system font.
 *
 * The last four were absent until 29 December 2026, when the licence
 * position was resolved and they were cleared to serve. They are a
 * product decision rather than an audit result; the record is in
 * public/fonts/LICENCES.md, which the OFL requires to ship alongside
 * the cleared ones.
 *
 * Labels are the app's, so the same face is called the same thing in
 * both places: "Typefesse Claire-Obscure" rather than the run-on key.
 * The key is what is stored; the label is only ever read.
 *
 * Unlike the backend set, this list is static because the files are
 * static. A test asserts it matches what is in public/fonts and what
 * the stylesheet declares.
 */
export const BUNDLED_FONTS: Font[] = (
  [
    ["Gulax", "otf", "Gulax"],
    ["LeMurmure", "ttf", "Le Murmure"],
    ["Ouroboros", "otf", "Ouroboros"],
    ["PicNic", "otf", "PicNic"],
    ["Pilowlava", "otf", "Pilowlava"],
    ["Trickster", "ttf", "Trickster"],
    ["Bianzhidai", "otf", "Bianzhidai"],
    ["ScratchedLetters", "ttf", "Scratched Letters"],
    ["BasteleurBold", "ttf", "Basteleur Bold"],
    ["BasteleurMoonlight", "ttf", "Basteleur Moonlight"],
    ["Mess", "otf", "Mess"],
    ["TypefessePleine", "otf", "Typefesse Pleine"],
    ["TypefesseClaireObscure", "otf", "Typefesse Claire-Obscure"],
    ["AnotherTypewriter", "ttf", "Another Typewriter"],
    ["DieNasty", "ttf", "Die Nasty"],
    ["MetalLord", "ttf", "Metal Lord"],
    ["Ormont", "ttf", "Ormont"],
    ["ShoCardCapsNF", "ttf", "ShoCard Caps NF"],
    ["Retrohouse", "ttf", "Retrohouse"],
    ["28DaysLater", "ttf", "28 Days Later"],
    ["BlackDahlia", "ttf", "Black Dahlia"],
    ["Bocklin", "ttf", "Böcklin"],
  ] as const
).map(([key, ext, label]) => ({
  key,
  label,
  src: `/fonts/${key}.${ext}`,
  format: ext === "otf" ? ("opentype" as const) : ("truetype" as const),
}));
