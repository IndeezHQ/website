"use client";

import { Controls } from "../transport";
import type { Engine } from "../use-engine";

import { RemoteImage } from "@/components/remote-image";
import { VINYL } from "@/lib/player-chrome";

/**
 * A record, turning.
 *
 * The art is a photograph of a real twelve inch, label and all, so the
 * cover goes where a label goes. The circle is measured off the image
 * rather than guessed: the printed label is the only part of the
 * photograph that is not grey, which makes it findable.
 *
 * The sleeve behind it is the cover again, blurred and dimmed. A record
 * on its own floats; a record half out of its sleeve reads as a record.
 *
 * It keeps turning between tracks and stops where it is when paused,
 * because the animation is paused rather than removed. A disc that
 * snapped back to twelve o'clock on every pause would be a toy.
 */
export function VinylSkin({ engine }: { engine: Engine }) {
  const { current, cover, playing } = engine;
  if (!current) return null;

  const { centerX, centerY, diameter } = VINYL.label;

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="relative w-full" style={{ aspectRatio: "1.5 / 1" }}>
        {/* The sleeve: square, left, the disc sliding out of it. */}
        <div className="absolute inset-y-0 left-0 aspect-square overflow-hidden rounded-sm bg-black/50 shadow-2xl">
          <RemoteImage
            src={cover}
            alt=""
            className="h-full w-full object-cover"
          />
          {/* Card stock, not glass: a sleeve is printed, so it is the
              cover with a little wear rather than a blur of it. */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-black/30" />
          <div className="absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-black/45 to-transparent" />
        </div>

        <div
          className={`absolute inset-y-0 right-0 aspect-square ${
            playing ? "spin-disc" : "spin-disc spin-paused"
          }`}
        >
          {/* Under the record, showing through the label. */}
          <div
            className="absolute overflow-hidden rounded-full"
            style={{
              left: `${centerX * 100}%`,
              top: `${centerY * 100}%`,
              width: `${diameter * 100}%`,
              height: `${diameter * 100}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <RemoteImage
              src={cover}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={VINYL.src}
            alt=""
            aria-hidden
            /* The label is punched out so the cover shows through from
               underneath. closest-side, so 100% is half the width and
               the label's measured radius lands where it should: the
               default, farthest-corner, would make the hole 41% too
               big. */
            className="absolute inset-0 h-full w-full [mask-image:radial-gradient(circle_closest-side_at_50%_50%,transparent_33%,black_33.1%)] [-webkit-mask-image:radial-gradient(circle_closest-side_at_50%_50%,transparent_33%,black_33.1%)]"
          />

          {/* The spindle hole, which the cover would otherwise fill in. */}
          <div
            className="absolute size-[1.6%] rounded-full bg-black/80"
            style={{
              left: `${centerX * 100}%`,
              top: `${centerY * 100}%`,
              transform: "translate(-50%, -50%)",
            }}
          />
        </div>
      </div>

      <div className="w-full text-center">
        <p className="truncate text-base leading-tight font-semibold">
          {current.artistName}
        </p>
        <p className="text-muted truncate text-sm">{current.title}</p>
      </div>

      <Controls engine={engine} />
    </div>
  );
}
