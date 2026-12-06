"use client";

import { CassetteSkin } from "./cassette-skin";
import { DefaultSkin } from "./default-skin";
import { VinylSkin } from "./vinyl-skin";

import type { Engine } from "../use-engine";

import type { SkinKey } from "@/lib/player-chrome";

/**
 * Pick a look.
 *
 * One place, so Liked Songs and Discovery cannot drift into drawing
 * different sets of skins.
 *
 * Winamp falls through to Default. It is offered in the picker as a
 * desktop skin but its visualiser needs a Web Audio analyser on the
 * audio element, and for a cross origin stream that is either silence
 * or a refused load depending on how it is wired. Until the audio host
 * is known to send CORS headers, picking it quietly gets you Default
 * rather than a player that has stopped working.
 */
export function Skin({ which, engine }: { which: SkinKey; engine: Engine }) {
  switch (which) {
    case "vinyl":
      return <VinylSkin engine={engine} />;
    case "cassette":
      return <CassetteSkin engine={engine} />;
    default:
      return <DefaultSkin engine={engine} />;
  }
}
