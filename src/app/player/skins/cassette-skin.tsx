"use client";

import { CassetteTransport } from "./cassette-transport";
import type { Engine } from "../use-engine";

import { RemoteImage } from "@/components/remote-image";
import { HARDWARE as H, REEL, type Shell, shellFor } from "@/lib/player-chrome";

/**
 * A photoreal cassette over a tape deck.
 *
 * Every shell is a photograph with the label window and both spindle
 * holes punched out of its alpha channel, which is the whole design:
 * the artwork is laid in the window underneath and the reels between
 * the two, so the printed copy on the plastic stays over the picture.
 * Nothing here is cut out in CSS; the shell does it.
 *
 * The tape winds. Each reel's pack grows with its share of the track,
 * linearly, which is not the physics and is what the app does: two
 * players disagreeing about how full a reel looks halfway through a
 * song is worse than both being slightly wrong.
 *
 * Which shell a song gets is its id through the app's own hash, so a
 * track keeps the same cassette on a phone and on a desktop.
 */
export function CassetteSkin({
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
  const { current, cover, playing, position, duration } = engine;
  const shell = current ? shellFor(current.songId) : null;
  const done = duration > 0 ? Math.min(position / duration, 1) : 0;

  return (
    <div className="flex w-full flex-col gap-4">
      {shell && (
        <div
          className="relative w-full"
          style={{ aspectRatio: `${1 / shell.aspect}` }}
        >
          {/* Clipped to the window, not laid behind the whole picture: a
              cassette is not a rectangle and art behind all of it spills
              past the plastic into a square. */}
          <div
            className="absolute overflow-hidden"
            style={{
              left: `${shell.label.x * 100}%`,
              top: `${shell.label.y * 100}%`,
              width: `${shell.label.w * 100}%`,
              height: `${shell.label.h * 100}%`,
              backgroundColor: H.reelWell,
            }}
          >
            <RemoteImage
              src={cover}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>

          <Reel shell={shell} side="L" fill={1 - done} playing={playing} />
          <Reel shell={shell} side="R" fill={done} playing={playing} />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={shell.src}
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
        </div>
      )}

      {/* Under the cassette, centred: the app's hierarchy, artist first. */}
      <div className="text-center">
        <p className="truncate text-[32px] leading-tight font-extrabold tracking-[-0.6px] text-white">
          {current?.artistName || " "}
        </p>
        <p className="mt-1.5 truncate text-lg font-semibold text-white">
          {current?.title || " "}
        </p>
      </div>

      <CassetteTransport
        engine={engine}
        accent={accent}
        onBackground={onBackground}
        onShare={onShare}
      />
    </div>
  );
}

/**
 * A dark window, a wound pack of tape, and a hub that turns.
 *
 * Only the hub turns: the pack of tape on a reel is round, so a real
 * one shows no rotation in it either, and the hub's teeth are the only
 * thing your eye can follow. Placement and rotation are two elements,
 * because the centring is a transform and so is the spin, and one
 * keyframe doing both walks the reel diagonally across the cassette.
 */
function Reel({
  shell,
  side,
  fill,
  playing,
}: {
  shell: Shell;
  side: "L" | "R";
  fill: number;
  playing: boolean;
}) {
  const at = side === "L" ? shell.reelL : shell.reelR;
  /* Scaled past the hole so the window's edge is covered cleanly. */
  const diameter = shell.reelRadius * 2 * shell.reelCover;
  const on = Math.max(0, Math.min(1, fill));
  const pack = REEL.hub + (REEL.pack - REEL.hub) * on;
  const teeth = 6;

  return (
    <div
      aria-hidden
      className="absolute"
      style={{
        left: `${at.cx * 100}%`,
        top: `${at.cy * 100}%`,
        width: `${diameter * 100}%`,
        aspectRatio: "1 / 1",
        transform: "translate(-50%, -50%)",
      }}
    >
      <svg viewBox="-1 -1 2 2" className="h-full w-full">
        <circle r={1} fill={H.reelWell} />
        <circle r={pack} fill={H.tape} stroke={H.tapeEdge} strokeWidth={0.02} />
        <g className={playing ? "spin-reel" : "spin-reel spin-paused"}>
          <circle r={REEL.hub} fill={H.reelHub} />
          {Array.from({ length: teeth }, (_, n) => (
            <circle
              key={n}
              r={REEL.hub * 0.11}
              cy={-REEL.hub * 0.55}
              fill={H.reelTooth}
              transform={`rotate(${(360 / teeth) * n})`}
            />
          ))}
          <circle r={REEL.hub * 0.25} fill={H.reelPin} />
        </g>
      </svg>
    </div>
  );
}
