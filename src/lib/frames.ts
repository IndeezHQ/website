/**
 * The decorative frames that sit over a profile photo.
 *
 * A frame is a picture frame with a hole in it. The photo is clipped to a
 * shape and drawn underneath, so the frame's art covers the photo's edge.
 * The hole is the `aperture`, given as fractions of the frame's own square
 * canvas, and it carries a few percent of bleed on purpose: the photo box
 * is the aperture, not the visible opening, so the picture tucks under the
 * inner edge instead of leaving a hairline of background around it.
 *
 * Keys are stored verbatim in `theme_config.photo.frame` and are a
 * contract with the app. An unknown key means no frame, never an error,
 * which is what the app does and what a profile made on a newer build
 * will look like here until the art catches up.
 *
 * Each frame is cut for one shape and is not interchangeable: a circle
 * frame over a portrait photo would show the photo's corners through the
 * hole. A frame paired with the wrong shape is therefore ignored.
 *
 * Client safe. Forty two entries of six numbers, unlike the patterns,
 * whose paths are 392KB and have to stay on the server.
 *
 * Generated from src/data/profile-frames.json. A test asserts the two
 * agree and that every file is actually served.
 */

/** The only two shapes a frame is cut for. */
export type FrameShape = "circle" | "portrait";

export type Frame = {
  key: string;
  label: string;
  shape: FrameShape;
  /** The hole, as fractions of the square canvas. */
  aperture: {
    centerX: number;
    centerY: number;
    width: number;
    height: number;
  };
};

export const FRAMES: Frame[] = [
  {
    key: "circle-gilt-ring",
    label: "Gilt Ring",
    shape: "circle",
    aperture: {
      centerX: 0.4992,
      centerY: 0.495,
      width: 0.7054,
      height: 0.7054,
    },
  },
  {
    key: "circle-sunburst",
    label: "Sunburst",
    shape: "circle",
    aperture: {
      centerX: 0.499,
      centerY: 0.4993,
      width: 0.6435,
      height: 0.6435,
    },
  },
  {
    key: "circle-noir",
    label: "Noir",
    shape: "circle",
    aperture: {
      centerX: 0.4991,
      centerY: 0.4948,
      width: 0.6306,
      height: 0.6306,
    },
  },
  {
    key: "circle-ossuary",
    label: "Ossuary",
    shape: "circle",
    aperture: { centerX: 0.499, centerY: 0.498, width: 0.6934, height: 0.6934 },
  },
  {
    key: "circle-ouroboros",
    label: "Ouroboros",
    shape: "circle",
    aperture: {
      centerX: 0.5042,
      centerY: 0.4819,
      width: 0.7486,
      height: 0.7486,
    },
  },
  {
    key: "portrait-acanthus",
    label: "Acanthus",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4966,
      width: 0.5701,
      height: 0.7119,
    },
  },
  {
    key: "portrait-baroque",
    label: "Baroque",
    shape: "portrait",
    aperture: { centerX: 0.5, centerY: 0.4907, width: 0.553, height: 0.7122 },
  },
  {
    key: "portrait-gallery",
    label: "Gallery",
    shape: "portrait",
    aperture: {
      centerX: 0.4981,
      centerY: 0.4981,
      width: 0.5087,
      height: 0.6971,
    },
  },
  {
    key: "portrait-wave",
    label: "Wave",
    shape: "portrait",
    aperture: {
      centerX: 0.5004,
      centerY: 0.4982,
      width: 0.5546,
      height: 0.7594,
    },
  },
  {
    key: "portrait-antique-gilt",
    label: "Antique Gilt",
    shape: "portrait",
    aperture: { centerX: 0.4997, centerY: 0.501, width: 0.563, height: 0.8122 },
  },
  {
    key: "portrait-verdigris",
    label: "Verdigris",
    shape: "portrait",
    aperture: {
      centerX: 0.5004,
      centerY: 0.4993,
      width: 0.4996,
      height: 0.6562,
    },
  },
  {
    key: "portrait-ivory",
    label: "Ivory",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4993,
      width: 0.5328,
      height: 0.7296,
    },
  },
  {
    key: "portrait-onyx",
    label: "Onyx",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.5015,
      width: 0.4961,
      height: 0.6809,
    },
  },
  {
    key: "portrait-lacquer",
    label: "Lacquer",
    shape: "portrait",
    aperture: {
      centerX: 0.4993,
      centerY: 0.5041,
      width: 0.4987,
      height: 0.6986,
    },
  },
  {
    key: "portrait-royal",
    label: "Royal",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4918,
      width: 0.3915,
      height: 0.623,
    },
  },
  {
    key: "portrait-ossuary",
    label: "Ossuary",
    shape: "portrait",
    aperture: {
      centerX: 0.5007,
      centerY: 0.5014,
      width: 0.5312,
      height: 0.7581,
    },
  },
  {
    key: "portrait-serpent",
    label: "Serpent",
    shape: "portrait",
    aperture: {
      centerX: 0.5111,
      centerY: 0.4921,
      width: 0.4752,
      height: 0.7356,
    },
  },
  {
    key: "portrait-mustard",
    label: "Mustard",
    shape: "portrait",
    aperture: {
      centerX: 0.5004,
      centerY: 0.5008,
      width: 0.5745,
      height: 0.8085,
    },
  },
  {
    key: "portrait-deco",
    label: "Deco",
    shape: "portrait",
    aperture: { centerX: 0.4996, centerY: 0.5, width: 0.5415, height: 0.7698 },
  },
  {
    key: "portrait-doodle",
    label: "Doodle",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4982,
      width: 0.5139,
      height: 0.7522,
    },
  },
  {
    key: "portrait-comic",
    label: "Comic",
    shape: "portrait",
    aperture: { centerX: 0.4993, centerY: 0.5, width: 0.5116, height: 0.7584 },
  },
  {
    key: "portrait-graffiti",
    label: "Graffiti",
    shape: "portrait",
    aperture: { centerX: 0.5, centerY: 0.4963, width: 0.5074, height: 0.7676 },
  },
  {
    key: "portrait-neon-pink",
    label: "Neon Pink",
    shape: "portrait",
    aperture: {
      centerX: 0.4989,
      centerY: 0.4982,
      width: 0.6254,
      height: 0.911,
    },
  },
  {
    key: "portrait-neon-coral",
    label: "Neon Coral",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4986,
      width: 0.6514,
      height: 0.9154,
    },
  },
  {
    key: "portrait-neon-red",
    label: "Neon Red",
    shape: "portrait",
    aperture: {
      centerX: 0.5007,
      centerY: 0.4982,
      width: 0.6481,
      height: 0.9203,
    },
  },
  {
    key: "portrait-neon-orange",
    label: "Neon Orange",
    shape: "portrait",
    aperture: {
      centerX: 0.4993,
      centerY: 0.4989,
      width: 0.6386,
      height: 0.9249,
    },
  },
  {
    key: "portrait-neon-yellow",
    label: "Neon Yellow",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4993,
      width: 0.5582,
      height: 0.8275,
    },
  },
  {
    key: "portrait-neon-lime",
    label: "Neon Lime",
    shape: "portrait",
    aperture: {
      centerX: 0.4989,
      centerY: 0.4981,
      width: 0.6638,
      height: 0.9192,
    },
  },
  {
    key: "portrait-neon-turquoise",
    label: "Neon Turquoise",
    shape: "portrait",
    aperture: {
      centerX: 0.4985,
      centerY: 0.4978,
      width: 0.6376,
      height: 0.9112,
    },
  },
  {
    key: "portrait-neon-cyan",
    label: "Neon Cyan",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4982,
      width: 0.6451,
      height: 0.936,
    },
  },
  {
    key: "portrait-neon-cobalt",
    label: "Neon Cobalt",
    shape: "portrait",
    aperture: {
      centerX: 0.4993,
      centerY: 0.4982,
      width: 0.6199,
      height: 0.9082,
    },
  },
  {
    key: "portrait-neon-violet",
    label: "Neon Violet",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4996,
      width: 0.6262,
      height: 0.9173,
    },
  },
  {
    key: "portrait-splatter-candy",
    label: "Splatter Candy",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4967,
      width: 0.5509,
      height: 0.8255,
    },
  },
  {
    key: "portrait-splatter-confetti",
    label: "Splatter Confetti",
    shape: "portrait",
    aperture: {
      centerX: 0.4993,
      centerY: 0.4996,
      width: 0.5553,
      height: 0.8204,
    },
  },
  {
    key: "portrait-splatter-sunny",
    label: "Splatter Sunny",
    shape: "portrait",
    aperture: { centerX: 0.5, centerY: 0.4964, width: 0.5467, height: 0.8321 },
  },
  {
    key: "portrait-splatter-rave",
    label: "Splatter Rave",
    shape: "portrait",
    aperture: {
      centerX: 0.4985,
      centerY: 0.5007,
      width: 0.5598,
      height: 0.8186,
    },
  },
  {
    key: "portrait-splatter-tangerine",
    label: "Splatter Tangerine",
    shape: "portrait",
    aperture: {
      centerX: 0.4985,
      centerY: 0.4926,
      width: 0.5325,
      height: 0.7778,
    },
  },
  {
    key: "portrait-splatter-galaxy",
    label: "Splatter Galaxy",
    shape: "portrait",
    aperture: {
      centerX: 0.5004,
      centerY: 0.4965,
      width: 0.5244,
      height: 0.8429,
    },
  },
  {
    key: "portrait-splatter-electric",
    label: "Splatter Electric",
    shape: "portrait",
    aperture: {
      centerX: 0.4996,
      centerY: 0.4968,
      width: 0.5395,
      height: 0.8383,
    },
  },
  {
    key: "portrait-splatter-fiesta",
    label: "Splatter Fiesta",
    shape: "portrait",
    aperture: {
      centerX: 0.4982,
      centerY: 0.5007,
      width: 0.5328,
      height: 0.7806,
    },
  },
  {
    key: "portrait-splatter-sorbet",
    label: "Splatter Sorbet",
    shape: "portrait",
    aperture: {
      centerX: 0.4989,
      centerY: 0.5011,
      width: 0.5534,
      height: 0.8096,
    },
  },
  {
    key: "portrait-splatter-rainbow",
    label: "Splatter Rainbow",
    shape: "portrait",
    aperture: { centerX: 0.5, centerY: 0.5, width: 0.5476, height: 0.8351 },
  },
];

const byKey = new Map(FRAMES.map((f) => [f.key, f]));

/** Null for a key we do not have, which draws the bare shape. */
export function frame(key: string | null): Frame | null {
  return key ? (byKey.get(key) ?? null) : null;
}

/**
 * The frame to actually draw for a profile, or null.
 *
 * Both halves have to agree: a frame we do not have, or one cut for a
 * different shape than the photo is clipped to, draws nothing.
 */
export function frameFor(key: string | null, photoShape: string): Frame | null {
  const f = frame(key);
  return f && f.shape === photoShape ? f : null;
}

/** The frames offered for a given photo shape. Square and star have none. */
export const framesForShape = (photoShape: string): Frame[] =>
  FRAMES.filter((f) => f.shape === photoShape);

export const framePath = (key: string) => `/frames/${key}.webp`;
