/**
 * What the player looks like: the skin over it and the video behind it.
 *
 * Three independent layers, which is the app's model: background, skin,
 * and what is playing. Any combination is allowed, so none of them knows
 * about the others.
 *
 * Client safe. The pickers are client components and the geometry below
 * is read while rendering.
 */

/**
 * The four the app has. Winamp was a fifth here and is gone again: it
 * fell through to Default, which is worse than not offering it, and its
 * visualiser needs an answer about CORS on the audio host first.
 */
export type SkinKey = "default" | "vinyl" | "cassette" | "mp4";

export const SKINS: { key: SkinKey; label: string; note: string }[] = [
  { key: "default", label: "Default", note: "The cover, and nothing else." },
  { key: "vinyl", label: "Vinyl", note: "A record, turning." },
  { key: "cassette", label: "Cassette", note: "Reels, and a tape that winds." },
  { key: "mp4", label: "MP4", note: "A click wheel, in your own colour." },
];

export const isSkin = (v: unknown): v is SkinKey =>
  SKINS.some((s) => s.key === v);

/**
 * The background videos, from the public bucket the app uses.
 *
 * Hard coded from the handover rather than read from `background_videos`,
 * which is not granted to `anon` and whose columns are not documented
 * here. The files are the same ones the app plays, so this is parity
 * rather than a copy; it just will not notice a new one being added.
 *
 * Sizes matter. These run from 1.6MB to 14.3MB, so nothing loads until
 * somebody picks one and the default is none at all.
 */
const BUCKET =
  "https://nltkjzyrfnfeegtzkaig.supabase.co/storage/v1/object/public/player-backgrounds";

export type Background = { id: string; label: string; file: string };

export const BACKGROUNDS: Background[] = [
  { id: "television", label: "Television", file: "televisionBG.mp4" },
  { id: "whiterain", label: "White Rain", file: "whiterainBG-loop.mp4" },
  { id: "broadcast", label: "Broadcast", file: "broadcastBG.mp4" },
  { id: "stargate", label: "Stargate", file: "stargateBG.mp4" },
  { id: "galaga", label: "Galaga", file: "galagaBG.mp4" },
  { id: "vertigo", label: "Vertigo", file: "vertigoBG.mp4" },
  { id: "green", label: "Green", file: "greenBG.mp4" },
  { id: "twilight", label: "Twilight", file: "twilightBG.mp4" },
  { id: "bellair", label: "Bellair", file: "bellairBG-loop.mp4" },
  { id: "gaming", label: "Gaming", file: "gamingBG.mp4" },
];

export const backgroundUrl = (file: string) => `${BUCKET}/${file}`;

export const background = (id: string | null): Background | null =>
  BACKGROUNDS.find((b) => b.id === id) ?? null;

/**
 * The record and its sleeve, in the app's proportions.
 *
 * Everything is a fraction of the stage, which is the box the pair sit
 * in. The sleeve is in front and the record behind it, emerging to the
 * right: `sleeve` 74% and `record` 60% of a stage 1.12 times as wide as
 * it is tall, so they overlap by about a fifth.
 *
 * `label` is the disc's printed centre, 32% of the record, and the only
 * thing that turns. Nine seconds a revolution, as the app has it.
 */
export const VINYL = {
  src: "/player/vinyl.png",
  stageAspect: 1.12,
  sleeveWidth: 0.74,
  recordWidth: 0.6,
  recordRight: -0.02,
  /** Of the record, not of the stage. */
  labelWidth: 0.32,
  /** The photograph's own label, measured off it: where the hole goes. */
  labelCentre: { x: 0.4992, y: 0.5017 },
  /** A hair over the measured 0.3139, to cover the label's dark rim. */
  labelDiameter: 0.33,
  textureOpacity: 0.86,
  sleeveArtOpacity: 0.8,
  labelArtOpacity: 0.72,
} as const;

/**
 * The cassette shells, one per track.
 *
 * Every shell is a photograph with the label window and both reel holes
 * punched out of the alpha channel, so the artwork and the reels are
 * drawn underneath and show through.
 *
 * The numbers are the app's own, from `cassettes.ts`, rather than
 * measured again here: a reel a percent out looks like the art is wrong
 * rather than the constant, and two codebases quietly disagreeing about
 * where a hole is would be worse than either being slightly off.
 */
export type Shell = {
  key: string;
  src: string;
  /** Height over width, as the app stores it. */
  aspect: number;
  /** The artwork window, in fractions of the shell. */
  label: { x: number; y: number; w: number; h: number };
  /** Reel-window radius, a fraction of the width. */
  reelRadius: number;
  /** Scales the reel so it fills the window edge rather than stopping short. */
  reelCover: number;
  reelL: { cx: number; cy: number };
  reelR: { cx: number; cy: number };
};

export const SHELLS: Shell[] = [
  {
    key: "c90",
    src: "/player/cassettes/c90.webp",
    aspect: 1093 / 1439,
    label: { x: 0.084, y: 0.178, w: 0.828, h: 0.495 },
    reelRadius: 0.0471,
    reelCover: 1.1,
    reelL: { cx: 0.3117, cy: 0.462 },
    reelR: { cx: 0.6835, cy: 0.462 },
  },
  {
    key: "basf",
    src: "/player/cassettes/BASF.webp",
    aspect: 1027 / 1531,
    label: { x: 0.0958, y: 0.1501, w: 0.8052, h: 0.55 },
    reelRadius: 0.0536,
    reelCover: 1.1,
    reelL: { cx: 0.297, cy: 0.46 },
    reelR: { cx: 0.696, cy: 0.46 },
  },
  {
    key: "c60",
    src: "/player/cassettes/c60.webp",
    aspect: 1022 / 1539,
    label: { x: 0.075, y: 0.137, w: 0.845, h: 0.575 },
    reelRadius: 0.051,
    reelCover: 1.05,
    reelL: { cx: 0.295, cy: 0.465 },
    reelR: { cx: 0.696, cy: 0.465 },
  },
  {
    key: "stereo",
    src: "/player/cassettes/stereo.webp",
    aspect: 1162 / 1354,
    label: { x: 0.07, y: 0.215, w: 0.86, h: 0.43 },
    reelRadius: 0.05,
    reelCover: 1.05,
    reelL: { cx: 0.298, cy: 0.443 },
    reelR: { cx: 0.698, cy: 0.443 },
  },
];

/**
 * Which shell a song gets.
 *
 * Byte for byte the app's `cassetteForTrack`, so a track shows the same
 * cassette on a phone and on a desktop. `>>> 0` matters: without it a
 * high-bit character produces a negative and the two disagree.
 */
export function shellFor(songId: string): Shell {
  let hash = 0;
  for (let at = 0; at < songId.length; at++) {
    hash = (hash * 31 + songId.charCodeAt(at)) >>> 0;
  }
  return SHELLS[hash % SHELLS.length];
}

/**
 * One reel, in fractions of its own diameter.
 *
 * The pack grows linearly rather than by the square root of the fill.
 * That is not the physics, and it is what the app does, and matching
 * the app is the point: two players disagreeing about how full a reel
 * looks halfway through a song is worse than both being slightly wrong.
 */
export const REEL = {
  hub: 0.34,
  /** The pack at its fullest, stopping just inside the window. */
  pack: 0.92,
  /** One revolution, in milliseconds, matching the app. */
  spinMs: 2600,
} as const;

/** One vinyl revolution, in milliseconds, matching the app. */
export const VINYL_SPIN_MS = 9000;

/**
 * The silver transport, and where its five keys actually are.
 *
 * The app's measured fractions, and its key order: rewind, play and
 * stop on the red one, fast forward, background, share. `top` and
 * `bottom` keep the icons on the key face and off the lower shine.
 */
export const DECK = {
  src: "/player/cassettes/deck-buttons.webp",
  width: 2169,
  height: 725,
  top: 0.08,
  bottom: 0.78,
  keys: [
    { action: "previous", label: "REW", left: 0.0424, right: 0.207 },
    { action: "toggle", label: "PLAY", left: 0.231, right: 0.3965 },
    { action: "next", label: "F.FWD", left: 0.4177, right: 0.5823 },
    { action: "background", label: "BG", left: 0.604, right: 0.7626 },
    { action: "share", label: "SHARE", left: 0.7879, right: 0.9295 },
  ] as const,
};

/**
 * The hardware palette, from the app's `playerTheme`.
 *
 * Only what the two retro skins draw with. Kept as plain hex rather
 * than CSS variables because none of it is themeable: it is the colour
 * of a 1981 tape deck.
 */
export const HARDWARE = {
  panel: "#100e0c",
  panelInset: "#070605",
  plastic: "#1a1715",
  plasticRaised: "#211d19",
  plasticPressed: "#0c0a09",
  bevelLight: "rgba(255, 244, 220, 0.08)",
  bevelMedium: "rgba(214, 192, 154, 0.12)",
  bevelDark: "rgba(0, 0, 0, 0.96)",
  oil: "rgba(0, 0, 0, 0.72)",
  nicotine: "rgba(181, 155, 121, 0.2)",
  wornEdge: "rgba(232, 220, 200, 0.16)",
  textPrimary: "#e8dcc8",
  textSecondary: "#d6c0a0",
  fadedPrint: "rgba(232, 220, 200, 0.68)",
  deadPrint: "rgba(214, 192, 160, 0.42)",
  pink: "#ff008a",
  green: "#7cff7a",
  /** The cassette deck's own plate, which is cooler than the vinyl one. */
  deckPlate: "#1d1d20",
  deckCounter: "#242427",
  deckDigit: "#0e0d0b",
  deckDigitText: "#efe3b4",
  deckRail: "#3a3a3e",
  deckKeyLabel: "#f4eedd",
  tape: "#1b140e",
  tapeEdge: "#2a2018",
  reelWell: "#0a0908",
  reelHub: "#e9e6df",
  reelTooth: "#4a4640",
  reelPin: "#17140f",
} as const;

export type DeckAction = (typeof DECK.keys)[number]["action"];

/**
 * Split a list into pages.
 *
 * `songs-artwork-batch` takes five hundred ids and answers 400 above
 * that, so a long library is several calls. Pure, and tested as such:
 * the alternative was a component test that rendered twelve hundred
 * rows to count them, which was slow enough to go flaky under load.
 */
export function inPages<T>(items: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let at = 0; at < items.length; at += size) {
    pages.push(items.slice(at, at + size));
  }
  return pages;
}

/** What `songs-artwork-batch` accepts in one call. */
export const ARTWORK_PAGE = 500;

/**
 * The MP4: a click-wheel player, in the app's numbers.
 *
 * The body is anodised in the profile's accent, which is the whole
 * idea. The app tried the background colour first and it came out
 * near-black on a dark theme; the accent is the vivid one somebody
 * actually chose.
 *
 * The screen is a fixed light panel on purpose, so whatever colour the
 * body is, the accent still reads against it on the progress line.
 *
 * Our own device. The form is fair game; the name and the marks are
 * not, so nothing here says iPod and no Apple glyph is drawn.
 */
export const MP4 = {
  /** The brushed grain over the colour. 2.27MB of PNG in the app. */
  texture: "/player/panel-noise.webp",
  textureOpacity: 0.3,
  /** Of the screen's width. */
  artworkWidth: 0.44,
  wheelWidth: 0.62,
  /** The lean. The sign is settled by looking: see the skin. */
  tiltDegrees: 24,
  perspective: 600,
  /** Of the cover's height, and how far it fades. */
  reflectionHeight: 0.28,
  reflectionOpacity: 0.25,
  /** One turn of the wheel, in seconds of audio. */
  secondsPerRevolution: 45,
  /** How far a pointer moves before a tap becomes a scrub. */
  scrubThresholdPx: 10,
  /** The centre button, as a share of the wheel. */
  centreButton: 0.42,
} as const;

/**
 * The screen. A constant light panel, not themed: the point of it is
 * that the profile's colour has something steady to read against.
 */
export const LCD = {
  bg: "#eef1f5",
  header: "#dfe6ee",
  text: "#1b1c20",
  muted: "#71747c",
  line: "#c9ccd2",
} as const;

/** The wheel stays classic silver. The colour lives on the body. */
export const WHEEL = {
  face: "#eeeef0",
  rim: "#c7c7cc",
  label: "#8c8c91",
  button: "#e2e2e6",
  buttonRim: "#b7b7bd",
  buttonGlyph: "#9a9a9f",
} as const;
