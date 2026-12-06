"use client";

import { VinylTransport } from "./vinyl-transport";
import type { Engine } from "../use-engine";

import { RemoteImage } from "@/components/remote-image";
import { HARDWARE as H, VINYL } from "@/lib/player-chrome";

/**
 * A worn sleeve with a record coming out of it, and a deck below.
 *
 * The app's proportions: the sleeve is 74% of the stage and the record
 * 60%, in a box 1.12 times as wide as it is tall, so they overlap by
 * about a fifth. The sleeve is in front, with a z-index to say so.
 *
 * **Only the label turns.** That is both what a real record does and
 * the thing that makes it look like one: the grooves are concentric,
 * so the only rotation your eye can see is the label going round, and
 * the highlight down the disc is light in the room rather than a mark
 * on the record. Nine seconds a revolution, as the app has it.
 *
 * The artwork is dimmed on both the sleeve and the label, which is the
 * app's doing and the reason the skin reads as a photograph of an old
 * record rather than a product shot.
 */
export function VinylSkin({
  engine,
  accent,
  onBackground,
  onShare,
}: {
  engine: Engine;
  accent: string;
  onBackground: () => void;
  onShare: () => void;
}) {
  const { current, cover, playing } = engine;

  return (
    <div className="flex w-full flex-col gap-4">
      <div
        className="relative mx-auto w-full"
        style={{ aspectRatio: `${VINYL.stageAspect} / 1` }}
      >
        {/* Behind the sleeve, emerging to the right. */}
        <div
          className="absolute top-1/2 aspect-square -translate-y-1/2 overflow-hidden rounded-full"
          style={{
            width: `${VINYL.recordWidth * 100}%`,
            right: `${VINYL.recordRight * 100}%`,
          }}
        >
          {/*
            Two elements for the label, because the centring is a
            transform and so is the spin: one keyframe doing both
            interpolates between them and walks the label off the
            spindle while it turns.
          */}
          <span
            className="absolute overflow-hidden rounded-full"
            style={{
              left: `${VINYL.labelCentre.x * 100}%`,
              top: `${VINYL.labelCentre.y * 100}%`,
              width: `${VINYL.labelDiameter * 100}%`,
              height: `${VINYL.labelDiameter * 100}%`,
              transform: "translate(-50%, -50%)",
              backgroundColor: H.panelInset,
            }}
          >
            <span
              className={`block h-full w-full ${
                playing ? "spin-disc" : "spin-disc spin-paused"
              }`}
            >
              <RemoteImage
                src={cover}
                alt=""
                className="h-full w-full object-cover"
                style={{ opacity: VINYL.labelArtOpacity }}
              />
            </span>
          </span>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={VINYL.src}
            alt=""
            aria-hidden
            /* Still, deliberately. The label is punched out so the
               cover shows through; closest-side so 100% is half the
               width and the measured radius lands where it should. */
            className="absolute inset-0 h-full w-full [mask-image:radial-gradient(circle_closest-side_at_50%_50%,transparent_33%,black_33.1%)] [-webkit-mask-image:radial-gradient(circle_closest-side_at_50%_50%,transparent_33%,black_33.1%)]"
            style={{ opacity: VINYL.textureOpacity }}
          />

          <span
            aria-hidden
            className="absolute size-[3%] rounded-full border"
            style={{
              left: `${VINYL.labelCentre.x * 100}%`,
              top: `${VINYL.labelCentre.y * 100}%`,
              transform: "translate(-50%, -50%)",
              backgroundColor: "#050403",
              borderColor: H.wornEdge,
            }}
          />
        </div>

        {/* The sleeve, in front. */}
        <div
          className="absolute top-1/2 left-0 z-10 aspect-square -translate-y-1/2 overflow-hidden rounded-[2px] border shadow-[0_14px_20px_rgba(0,0,0,0.88)]"
          style={{
            width: `${VINYL.sleeveWidth * 100}%`,
            backgroundColor: H.panelInset,
            borderTopColor: H.bevelMedium,
            borderLeftColor: H.bevelLight,
            borderRightColor: H.bevelDark,
            borderBottomColor: H.bevelDark,
          }}
        >
          <RemoteImage
            src={cover}
            alt=""
            className="h-full w-full object-cover"
            style={{ opacity: VINYL.sleeveArtOpacity }}
          />

          {/* Wear: an inner line, a bright right edge, a worn left one. */}
          <span
            aria-hidden
            className="absolute inset-0 border-2"
            style={{ borderColor: H.nicotine }}
          />
          <span
            aria-hidden
            className="absolute inset-y-0 right-0 w-2"
            style={{ backgroundColor: H.bevelLight }}
          />
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-[3px]"
            style={{ backgroundColor: H.wornEdge }}
          />

          {/* A snug bar that hugs its two lines, not a fixed gradient. */}
          <div
            className="absolute inset-x-0 bottom-0 px-3.5 py-2"
            style={{ backgroundColor: H.oil }}
          >
            <p className="truncate text-xl leading-tight font-extrabold tracking-[-0.3px] text-white">
              {current?.artistName || " "}
            </p>
            <p className="mt-px truncate text-[13px] font-semibold text-white/90">
              {current?.title || " "}
            </p>
          </div>
        </div>
      </div>

      <VinylTransport
        engine={engine}
        accent={accent}
        onBackground={onBackground}
        onShare={onShare}
      />
    </div>
  );
}
