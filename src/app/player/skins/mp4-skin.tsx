"use client";

import { useState } from "react";

import { Mp4ClickWheel } from "./mp4-wheel";
import { clock } from "../transport";
import type { Engine } from "../use-engine";

import { RemoteImage } from "@/components/remote-image";
import { LCD, MP4 } from "@/lib/player-chrome";

/**
 * The MP4: a click-wheel player, anodised in the profile's colour.
 *
 * Three layers. A black surround, the same black as the site's own
 * chrome, so the device reads as an object sitting on something. The
 * body, which is the profile's accent under a brushed grain and a
 * shading gradient, because anodised metal is a colour you can see the
 * metal through. Then a light screen and a silver wheel on top of it.
 *
 * The screen does not take the theme and the wheel does not either.
 * That is the point rather than an omission: the colour is the body,
 * and it needs something steady to be a colour against. A themed
 * screen with a themed wheel on a themed body is one coloured shape.
 *
 * Our own device. The form is fair game and the name is not, so
 * nothing here says iPod and no Apple glyph is drawn.
 *
 * The app flips its in-body chrome light or dark depending on how the
 * accent reads. Nothing is written on the body here: the mode pill and
 * the options button live in the page's own bar above the device, so
 * there is nothing on the metal to keep legible.
 */
export function Mp4Skin({
  engine,
  accent,
  onMode,
}: {
  engine: Engine;
  accent: string;
  onMode: () => void;
}) {
  const { current, cover, playing, position, duration, index, tracks } = engine;

  /* While the wheel is turning, the bar shows where it would land
     rather than where the audio is. That is the thing that makes the
     wheel and the bar read as one control rather than two. */
  const [scrub, setScrub] = useState<number | null>(null);
  const shown = scrub ?? position;

  const done = duration > 0 ? Math.min(Math.max(shown / duration, 0), 1) : 0;
  const left = duration > 0 ? Math.max(0, duration - shown) : 0;

  return (
    <div
      className="w-full overflow-hidden rounded-[34px] p-2"
      style={{ backgroundColor: "#000" }}
    >
      {/* The body. The colour is the base so it is unmistakably the
          colour; everything above it is grain and light. */}
      <div
        className="relative overflow-hidden rounded-[30px]"
        style={{
          backgroundColor: accent,
          boxShadow: "0 6px 16px rgba(0,0,0,0.32)",
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url("${MP4.texture}")`,
            opacity: MP4.textureOpacity,
          }}
        />
        {/* Curve: a sheen at the top falling away to a shade. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.06) 40%, rgba(0,0,0,0.12) 72%, rgba(0,0,0,0.3) 100%)",
          }}
        />
        {/* The edge: light where a room light would catch it. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[30px]"
          style={{
            borderWidth: 1.5,
            borderStyle: "solid",
            borderTopColor: "rgba(255,255,255,0.5)",
            borderLeftColor: "rgba(255,255,255,0.28)",
            borderRightColor: "rgba(0,0,0,0.13)",
            borderBottomColor: "rgba(0,0,0,0.22)",
          }}
        />

        <div className="relative flex flex-col items-center gap-5 px-[18px] pt-5 pb-7">
          <Screen
            engine={engine}
            accent={accent}
            cover={cover}
            shown={shown}
            done={done}
            left={left}
          />

          <Mp4ClickWheel
            size={WHEEL_SIZE}
            playing={playing}
            position={position}
            duration={duration}
            onToggle={engine.toggle}
            onPrevious={() => engine.skip(-1)}
            onNext={() => engine.skip(1)}
            onMenu={onMode}
            onScrubPreview={setScrub}
            onScrubCommit={engine.seek}
          />

          {/* Nothing else is written on the body: a device with a
              caption under it is a picture of a device. */}
          <span className="sr-only">
            {current
              ? `${current.title}, ${index !== null ? index + 1 : 0} of ${tracks.length}`
              : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

/* The screen is a fixed width here rather than a share of the window,
   because the device is a fixed-width card in our layout and the app's
   percentages are of a phone. These are the app's proportions applied
   to the card: artwork 44% of the screen, wheel 62%. */
const SCREEN_WIDTH = 344;
const ARTWORK_SIZE = Math.round(SCREEN_WIDTH * MP4.artworkWidth);
const WHEEL_SIZE = Math.round(SCREEN_WIDTH * MP4.wheelWidth);

function Screen({
  engine,
  accent,
  cover,
  shown,
  done,
  left,
}: {
  engine: Engine;
  accent: string;
  cover: string | null;
  shown: number;
  done: number;
  left: number;
}) {
  const { current, playing, duration, index, tracks } = engine;

  return (
    <div
      className="w-full overflow-hidden rounded-[10px]"
      style={{
        backgroundColor: LCD.bg,
        borderWidth: 1,
        borderStyle: "solid",
        borderTopColor: "#ffffff",
        borderLeftColor: "#cdd0d6",
        borderRightColor: "#cdd0d6",
        borderBottomColor: "#a7abb4",
        boxShadow: "0 3px 8px rgba(0,0,0,0.18)",
      }}
    >
      <div
        className="flex h-[26px] items-center justify-between px-2.5"
        style={{
          backgroundColor: LCD.header,
          borderBottom: `1px solid ${LCD.line}`,
        }}
      >
        <span
          className="truncate text-xs font-semibold"
          style={{ color: LCD.muted }}
        >
          {playing ? "Now Playing" : "Liked Songs"}
        </span>
        <span className="flex items-center gap-1.5">
          <Glyph playing={playing} accent={accent} />
          <Battery />
        </span>
      </div>

      <div className="flex items-start gap-3.5 p-3.5">
        <Artwork cover={cover} />

        <div className="min-w-0 flex-1">
          <p
            className="line-clamp-2 text-[17px] font-bold"
            style={{ color: LCD.text }}
          >
            {current?.title || " "}
          </p>
          <p
            className="truncate text-[13px] font-medium"
            style={{ color: LCD.muted }}
          >
            {current?.artistName || " "}
          </p>
          <p
            className="truncate text-[13px] font-medium"
            style={{ color: LCD.muted }}
          >
            {current?.labelName || " "}
          </p>
          {index !== null && (
            <p
              className="mt-1.5 text-[13px] font-medium"
              style={{ color: LCD.muted }}
            >
              {index + 1} of {tracks.length}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 pb-3">
        <span
          className="min-w-[34px] text-[11px] font-medium tabular-nums"
          style={{ color: LCD.muted }}
        >
          {clock(shown)}
        </span>
        <span
          className="h-1 flex-1 overflow-hidden rounded-sm"
          style={{ backgroundColor: LCD.line }}
        >
          <span
            className="block h-full rounded-sm"
            style={{ width: `${done * 100}%`, backgroundColor: accent }}
          />
        </span>
        <span
          className="min-w-[34px] text-right text-[11px] font-medium tabular-nums"
          style={{ color: LCD.muted }}
        >
          {duration > 0 ? `-${clock(left)}` : "--:--"}
        </span>
      </div>
    </div>
  );
}

/**
 * The cover, leaning, with a short reflection under it.
 *
 * The two share **one** transform. That is the whole trick: reflect
 * first and tilt the pair together, so the reflection lies in the
 * cover's plane. Mirroring the already-tilted image reflects in screen
 * space and comes out a flat square under a leaning cover, which is
 * the thing that looks wrong without being obvious why.
 */
function Artwork({ cover }: { cover: string | null }) {
  return (
    <div
      className="shrink-0"
      style={{ filter: "drop-shadow(3px 5px 7px rgba(0,0,0,0.26))" }}
    >
      <div
        style={{
          transform: `perspective(${MP4.perspective}px) rotateY(${-MP4.tiltDegrees}deg)`,
          transformOrigin: "center",
        }}
      >
        <span
          className="block overflow-hidden rounded-[3px]"
          style={{ width: ARTWORK_SIZE, height: ARTWORK_SIZE }}
        >
          <RemoteImage
            src={cover}
            alt=""
            className="h-full w-full object-cover"
          />
        </span>

        <span
          className="relative mt-0.5 block overflow-hidden"
          style={{
            width: ARTWORK_SIZE,
            height: Math.round(ARTWORK_SIZE * MP4.reflectionHeight),
            opacity: MP4.reflectionOpacity,
          }}
        >
          {/* A full-height copy, flipped about its own centre, clipped
              to the band above. Its top rows are therefore the cover's
              bottom rows, which is what a reflection is. Flipping about
              the top instead sends the whole thing up out of the clip
              and leaves a nearly empty smudge. */}
          <span
            className="absolute inset-x-0 top-0 block overflow-hidden"
            style={{ height: ARTWORK_SIZE, transform: "scaleY(-1)" }}
          >
            <RemoteImage
              src={cover}
              alt=""
              className="h-full w-full object-cover"
            />
          </span>
          {/* Fades into the screen rather than stopping. */}
          <span
            aria-hidden
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(rgba(238,241,245,0.15), ${LCD.bg})`,
            }}
          />
        </span>
      </div>
    </div>
  );
}

const Glyph = ({ playing, accent }: { playing: boolean; accent: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-3" fill={accent}>
    {playing ? (
      <path d="M8 5.2v13.6L19 12z" />
    ) : (
      <>
        <rect x="7" y="5.2" width="3.6" height="13.6" rx="1" />
        <rect x="13.4" y="5.2" width="3.6" height="13.6" rx="1" />
      </>
    )}
  </svg>
);

/* Decorative, like the one on the real thing: it is part of the look
   of a screen, not a reading of anything. */
const Battery = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none">
    <rect
      x="2"
      y="8"
      width="17"
      height="8"
      rx="2"
      stroke={LCD.muted}
      strokeWidth="1.5"
    />
    <rect x="4" y="10" width="13" height="4" rx="1" fill={LCD.muted} />
    <rect x="20.5" y="10.5" width="2" height="3" rx="1" fill={LCD.muted} />
  </svg>
);
