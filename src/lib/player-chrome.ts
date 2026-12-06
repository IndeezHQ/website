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

export type SkinKey = "default" | "vinyl" | "cassette" | "winamp";

export const SKINS: {
  key: SkinKey;
  label: string;
  note: string;
  /** Winamp is a desktop idea. A 1992 window does not want a phone. */
  wideOnly?: boolean;
}[] = [
  { key: "default", label: "Default", note: "The cover, and nothing else." },
  { key: "vinyl", label: "Vinyl", note: "A record, turning." },
  { key: "cassette", label: "Cassette", note: "Reels, and a tape that winds." },
  {
    key: "winamp",
    label: "Winamp",
    note: "It really whips the llama's ass.",
    wideOnly: true,
  },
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
 * The vinyl disc.
 *
 * The art is a photograph of a record, so the sleeve's cover goes in the
 * label, measured off the image rather than guessed: the printed label is
 * the only part of it that is not grey.
 */
export const VINYL = {
  src: "/player/vinyl.png",
  /**
   * Centre and diameter of the printed label, as fractions of the disc.
   *
   * A hair wider than the 0.3139 the measurement gave, which found the
   * printed ink. The label's own dark rim is outside that and showed as
   * a purple halo round the cover; this covers it.
   */
  label: { centerX: 0.4992, centerY: 0.5017, diameter: 0.33 },
};

/**
 * The cassette shells, one per track.
 *
 * Every shell is a photograph with the label window and both reel holes
 * punched out of it, so the artwork and the reels are drawn underneath
 * and show through. The numbers are the holes, measured off the alpha
 * channel of each file rather than eyeballed, as fractions of the image.
 *
 * `reel` is the hole the spindle shows through. The tape pack is drawn to
 * fill it, so a reel that is too large would spill past the hub and over
 * the shell.
 */
export type Shell = {
  key: string;
  src: string;
  /** Intrinsic size, so the box keeps the photograph's own proportions. */
  width: number;
  height: number;
  /**
   * The label window, as fractions of the image.
   *
   * The artwork is clipped to this rather than laid behind the whole
   * picture. A cassette is not a rectangle: the corners and the margins
   * around the shell are transparent too, and art behind all of it
   * spills out past the plastic into a square.
   *
   * Where a shell has two label bands with the hub between them, this
   * is the box around both. The hub is opaque, so it covers the gap.
   */
  label: { left: number; right: number; top: number; bottom: number };
  /**
   * The spindle holes. `radius` and the two x values are fractions of
   * the image's width, `y` a fraction of its height, so a circle sized
   * in width units lands round.
   */
  reel: { radius: number; y: number; leftX: number; rightX: number };
};

export const SHELLS: Shell[] = [
  {
    key: "c60",
    src: "/player/cassettes/c60.webp",
    width: 1539,
    height: 1022,
    label: { left: 0.08, right: 0.916, top: 0.141, bottom: 0.561 },
    reel: { radius: 0.0505, y: 0.4635, leftX: 0.2965, rightX: 0.696 },
  },
  {
    key: "c90",
    src: "/player/cassettes/c90.webp",
    width: 1439,
    height: 1093,
    label: { left: 0.085, right: 0.913, top: 0.178, bottom: 0.67 },
    reel: { radius: 0.047, y: 0.461, leftX: 0.312, rightX: 0.685 },
  },
  {
    key: "basf",
    src: "/player/cassettes/BASF.webp",
    width: 1531,
    height: 1027,
    label: { left: 0.096, right: 0.901, top: 0.152, bottom: 0.575 },
    reel: { radius: 0.055, y: 0.4615, leftX: 0.298, rightX: 0.6955 },
  },
  {
    key: "stereo",
    src: "/player/cassettes/stereo.webp",
    width: 1354,
    height: 1162,
    label: { left: 0.071, right: 0.926, top: 0.219, bottom: 0.638 },
    reel: { radius: 0.041, y: 0.439, leftX: 0.3, rightX: 0.697 },
  },
];

/**
 * Which shell a song gets.
 *
 * By the song's id, so a track keeps the same cassette every time it is
 * played rather than shuffling under you between sessions. Any stable
 * hash would do; this one is small and has no dependencies.
 */
export function shellFor(songId: string): Shell {
  let hash = 0;
  for (let at = 0; at < songId.length; at++) {
    hash = (hash * 31 + songId.charCodeAt(at)) >>> 0;
  }
  return SHELLS[hash % SHELLS.length];
}

/**
 * The silver transport, and where its five keys actually are.
 *
 * One photograph of a five key deck, so the controls are hotspots over
 * it. Measured by averaging four rows of the image and finding the gaps
 * between the keys, because a key drawn where the picture has a seam
 * looks broken in a way that is hard to place.
 *
 * The red one is second from the left, which on a real deck is record.
 * There is nothing to record here, so it takes play and pause: it is the
 * key the eye goes to and that is the key you want.
 */
export const DECK = {
  src: "/player/cassettes/deck-buttons.webp",
  width: 2169,
  height: 725,
  top: 0.0662,
  bottom: 0.92,
  keys: [
    { action: "previous", left: 0.0424, right: 0.2135 },
    { action: "toggle", left: 0.2296, right: 0.3983 },
    { action: "stop", left: 0.4149, right: 0.5841 },
    { action: "mute", left: 0.6017, right: 0.769 },
    { action: "next", left: 0.7852, right: 0.9576 },
  ] as const,
};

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
