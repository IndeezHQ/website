"use client";

import { CassetteSkin } from "./cassette-skin";
import { DefaultSkin } from "./default-skin";
import { Mp4Skin } from "./mp4-skin";
import { VinylSkin } from "./vinyl-skin";

import type { Engine } from "../use-engine";

import type { SkinKey } from "@/lib/player-chrome";

/**
 * Pick a look.
 *
 * One place, so Liked Songs and Discovery cannot drift into drawing
 * different sets of skins.
 */
export type SkinProps = {
  engine: Engine;
  /** The profile's own accent, which the controls take. */
  accent: string;
  /** The retro skins have a BG key that opens the picker directly. */
  onBackground: () => void;
  onShare: () => void;
  /** The MP4's MENU key, which on the app opens the source sheet. */
  onMode: () => void;
};

export function Skin({ which, ...rest }: SkinProps & { which: SkinKey }) {
  switch (which) {
    case "vinyl":
      return <VinylSkin {...rest} />;
    case "cassette":
      return <CassetteSkin {...rest} />;
    case "mp4":
      return (
        <Mp4Skin
          engine={rest.engine}
          accent={rest.accent}
          onMode={rest.onMode}
        />
      );
    default:
      return <DefaultSkin engine={rest.engine} accent={rest.accent} />;
  }
}
