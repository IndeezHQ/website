"use client";

import { Controls } from "../transport";
import type { Engine } from "../use-engine";

import { RemoteImage } from "@/components/remote-image";

/**
 * The cover, a scrim, and the names. No art of its own.
 *
 * Artist over title and set larger, which is the app's order: on a
 * discovery feed the artist is the thing you are deciding about.
 *
 * The app makes the artist tappable through to their profile. Not here
 * yet: `get_liked_songs` returns `artist_profile_id` and profiles are
 * addressed by handle, so there is nothing to link to without another
 * lookup. Plain text beats a link that 404s.
 */
export function DefaultSkin({ engine }: { engine: Engine }) {
  const { current, cover } = engine;
  if (!current) return null;

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-black/40 shadow-2xl">
        <RemoteImage
          src={cover}
          alt=""
          className="h-full w-full object-cover"
        />

        {/* Bottom strip, over the cover rather than under it. */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-5 pt-16 pb-4">
          <p className="truncate text-lg leading-tight font-semibold text-white">
            {current.artistName}
          </p>
          <p className="truncate text-sm text-white/70">{current.title}</p>
        </div>
      </div>

      <Controls engine={engine} />
    </div>
  );
}
