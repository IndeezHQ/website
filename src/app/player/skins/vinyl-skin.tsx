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
 * The sleeve is in front and the disc behind it, so the record comes
 * out of the sleeve. Drawn the other way round it reads as a disc
 * resting on a square, which is not a thing anybody has seen.
 *
 * **Only the label turns.** The photograph holds still, which is both
 * correct and the thing that makes it look real: a record's grooves
 * are concentric, so a real one shows no rotation in them either, and
 * the only cue your eye has is the label going round. The highlight
 * down the disc is light on the vinyl, and light does not travel with
 * the record. Spinning the whole photograph dragged the reflection
 * round with it, which is what made it read as a graphic rather than
 * an object.
 *
 * The label keeps turning between tracks and stops where it is when
 * paused, because the animation is paused rather than removed. One
 * that snapped back to twelve o'clock on every pause would be a toy.
 */
export function VinylSkin({ engine }: { engine: Engine }) {
  const { current, cover, playing } = engine;
  if (!current) return null;

  const { centerX, centerY, diameter } = VINYL.label;

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="relative w-full" style={{ aspectRatio: "1.5 / 1" }}>
        {/*
          The record is drawn first and the sleeve over it, so the disc
          comes out of the sleeve rather than sitting on top of it. The
          other way round reads as a record resting on a square, which
          is not a thing anybody has seen.
        */}
        <div className="absolute inset-y-0 right-0 aspect-square">
          {/*
            The label, and only the label. Two elements, because the
            centring is a transform and so is the spin: one keyframe
            animating from `translate(-50%, -50%)` to `rotate(360deg)`
            interpolates between them and walks the label off the
            spindle while it turns.
          */}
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
            <div
              className={`h-full w-full ${
                playing ? "spin-disc" : "spin-disc spin-paused"
              }`}
            >
              <RemoteImage
                src={cover}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={VINYL.src}
            alt=""
            aria-hidden
            /* Still. See the note at the top: the reflection is light
               on the record, not a mark on it.

               The label is punched out so the cover shows through from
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

        {/* The sleeve, in front, with the record half out of it. */}
        <div className="absolute inset-y-0 left-0 aspect-square overflow-hidden rounded-sm bg-black/50 shadow-2xl">
          <RemoteImage
            src={cover}
            alt=""
            className="h-full w-full object-cover"
          />
          {/* Card stock, not glass: a sleeve is printed, so it is the
              cover with a little wear rather than a blur of it. */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-black/30" />
          <div className="absolute inset-y-0 right-0 w-[6%] bg-gradient-to-l from-black/40 to-transparent" />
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
