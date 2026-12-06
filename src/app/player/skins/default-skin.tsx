"use client";

import { Scrubber } from "../transport";
import { Transport } from "../transport-icons";
import type { Engine } from "../use-engine";

import { RemoteImage } from "@/components/remote-image";
import { readableTextOn } from "@/lib/theme";

/**
 * The cover, and the names under it. No art of its own.
 *
 * The app's hierarchy, which is not the obvious one: the artist is the
 * hero at 32px and the song sits quietly under it, because Indeez is
 * about who made the thing. The label is the same size as the song and
 * differs only in colour.
 *
 * Two clusters rather than one row of four: previous and next flush
 * left, play and share flush right, so the primary control is somewhere
 * your thumb expects and the four do not read as a scattered set.
 *
 * The play button takes the profile's accent, with black or white on it
 * depending which stays legible, exactly as the app does.
 */
export function DefaultSkin({
  engine,
  accent,
}: {
  engine: Engine;
  accent: string;
}) {
  const { current, cover, playing, loading, problem, index, tracks } = engine;

  return (
    <div className="flex w-full flex-col">
      {/* Barely rounded: a heavy radius on a square reads as a mistake. */}
      <div className="mx-auto aspect-square w-full overflow-hidden rounded bg-black/40 shadow-[0_18px_28px_rgba(0,0,0,0.5)]">
        <RemoteImage
          src={cover}
          alt=""
          className="h-full w-full object-cover"
        />
      </div>

      <div className="mt-8">
        {problem ? (
          <p className="text-accent h-6 text-xs">{problem}</p>
        ) : (
          <div className="h-6">
            <Scrubber engine={engine} />
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Round
              label="Previous"
              onClick={() => engine.skip(-1)}
              disabled={index === null || index === 0}
            >
              <Transport name="previous" className="size-6" />
            </Round>
            <Round
              label="Next"
              onClick={() => engine.skip(1)}
              disabled={index === null || index >= tracks.length - 1}
            >
              <Transport name="next" className="size-6" />
            </Round>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={engine.toggle}
              disabled={loading || index === null}
              aria-label={playing ? "Pause" : "Play"}
              aria-pressed={playing}
              className="grid size-15 place-items-center rounded-full transition-transform active:scale-95 disabled:opacity-40"
              style={{ backgroundColor: accent, color: readableTextOn(accent) }}
            >
              <Transport name={playing ? "pause" : "play"} className="size-7" />
            </button>
          </div>
        </div>

        {/*
          Fixed line heights and a space for a missing value, so the card
          above does not change height from track to track.
        */}
        <div className="mt-6">
          <p className="truncate text-[32px] leading-tight font-extrabold tracking-[-0.6px] text-white">
            {current?.artistName || " "}
          </p>
          <p className="mt-1.5 truncate text-lg font-semibold text-white">
            {current?.title || " "}
          </p>
          <p className="text-muted mt-1 truncate text-lg font-medium">
            {current?.labelName || " "}
          </p>
        </div>
      </div>
    </div>
  );
}

function Round({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-11 place-items-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
