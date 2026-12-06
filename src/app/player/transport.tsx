"use client";

import { Transport as Glyph } from "./transport-icons";
import type { Engine } from "./use-engine";

/**
 * Play, pause, previous, next, and a scrubber.
 *
 * Shared by the skins that do not draw their own: Cassette has a silver
 * deck and Winamp has its own beveled row, and both of those are the
 * point of the skin rather than a control that happens to be there.
 */
export function Controls({ engine }: { engine: Engine }) {
  const { index, tracks, playing, loading, problem } = engine;

  return (
    <div className="flex flex-col items-center gap-3">
      {problem ? (
        <p className="text-accent text-xs">{problem}</p>
      ) : (
        <Scrubber engine={engine} />
      )}

      <div className="flex items-center gap-2">
        <Key
          label="Previous"
          icon="previous"
          onClick={() => engine.skip(-1)}
          disabled={index === null || index === 0}
        />
        <Key
          label={playing ? "Pause" : "Play"}
          icon={playing ? "pause" : "play"}
          onClick={engine.toggle}
          disabled={loading || index === null}
          primary
        />
        <Key
          label="Next"
          icon="next"
          onClick={() => engine.skip(1)}
          disabled={index === null || index >= tracks.length - 1}
        />
      </div>
    </div>
  );
}

export function Scrubber({ engine }: { engine: Engine }) {
  const { position, duration } = engine;

  return (
    <span className="flex w-full items-center gap-2">
      <span className="text-faint w-9 text-right text-[0.65rem] tabular-nums">
        {clock(position)}
      </span>
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={1}
        value={Math.min(position, duration || 0)}
        onChange={(e) => engine.seek(Number(e.target.value))}
        disabled={!duration}
        aria-label="Position"
        className="accent-accent min-w-0 flex-1"
      />
      <span className="text-faint w-9 text-[0.65rem] tabular-nums">
        {clock(duration)}
      </span>
    </span>
  );
}

function Key({
  label,
  icon,
  onClick,
  disabled,
  primary,
}: {
  label: string;
  icon: "play" | "pause" | "previous" | "next";
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`grid place-items-center rounded-full transition-colors disabled:opacity-30 ${
        primary ? "bg-fg text-bg size-12" : "hover:bg-fg/10 text-muted size-10"
      }`}
    >
      <Glyph name={icon} className={primary ? "size-5" : "size-4"} />
    </button>
  );
}

/** m:ss, and zero while the browser still has no idea how long it is. */
export function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
