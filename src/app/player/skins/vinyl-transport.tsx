"use client";

import { Transport } from "../transport-icons";
import { clock } from "../transport";
import type { Engine } from "../use-engine";

import { HARDWARE as H } from "@/lib/player-chrome";

/**
 * The hardware deck under the record.
 *
 * A bevelled panel carrying three lines of microprint, a time and a VU
 * rail between them, and a well of five plastic keys with LEDs. It is
 * the app's transport, down to the wording: the keys say REV, HOLD,
 * FWD, BG and SHARE, and the play key reads RUN when it is stopped.
 *
 * The bevels are four different border colours rather than a shadow:
 * light on the top and left, black on the right and bottom, which is
 * how moulded plastic catches a room light and is the whole reason
 * this reads as an object rather than a rounded rectangle.
 */
export function VinylTransport({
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
  const { position, duration, playing, index, tracks, loading } = engine;
  const done = duration > 0 ? Math.min(position / duration, 1) : 0;

  const bevel = {
    borderTopColor: H.bevelMedium,
    borderLeftColor: H.bevelLight,
    borderRightColor: H.bevelDark,
    borderBottomColor: H.bevelDark,
  };

  return (
    <div
      className="overflow-hidden rounded border px-2.5 pt-2 pb-2.5"
      style={{ backgroundColor: H.panel, ...bevel }}
    >
      <div className="mb-1.5 flex items-center justify-between">
        <Micro>Auto cue</Micro>
        <Micro>IC logic transport control</Micro>
        <Micro> </Micro>
      </div>

      <div className="mb-1.5 flex items-center gap-2">
        <Time accent={accent}>{clock(position)}</Time>
        <VuRail
          done={done}
          accent={accent}
          onSeek={engine.seek}
          max={duration}
        />
        <Time accent={accent}>{clock(duration)}</Time>
      </div>

      <div
        className="overflow-hidden rounded-[2px] border px-2 pt-[7px] pb-2"
        style={{
          backgroundColor: H.panelInset,
          borderTopColor: H.bevelDark,
          borderLeftColor: H.bevelDark,
          borderRightColor: H.bevelLight,
          borderBottomColor: H.bevelMedium,
        }}
      >
        <div className="flex items-start justify-center gap-1.5">
          <Key
            label="REV"
            onClick={() => engine.skip(-1)}
            disabled={index === null || index === 0}
          >
            <Transport name="previous" className="size-[23px]" />
          </Key>
          <Key
            label={playing ? "HOLD" : "RUN"}
            primary
            lit={playing ? H.green : accent}
            on={playing}
            onClick={engine.toggle}
            disabled={loading || index === null}
          >
            <Transport
              name={playing ? "pause" : "play"}
              className="size-[26px]"
            />
          </Key>
          <Key
            label="FWD"
            onClick={() => engine.skip(1)}
            disabled={index === null || index >= tracks.length - 1}
          >
            <Transport name="next" className="size-[23px]" />
          </Key>
          <Key label="BG" lit={accent} on onClick={onBackground}>
            <Camera />
          </Key>
          <Key label="SHARE" onClick={onShare} disabled={!engine.current}>
            <Share />
          </Key>
        </div>
      </div>
    </div>
  );
}

const Micro = ({ children }: { children: React.ReactNode }) => (
  <span
    className="text-[7px] font-black tracking-[1.3px] uppercase opacity-[0.46]"
    style={{ color: H.textSecondary }}
  >
    {children}
  </span>
);

const Time = ({
  accent,
  children,
}: {
  accent: string;
  children: React.ReactNode;
}) => (
  <span
    className="w-[42px] text-center text-[10px] font-black tracking-[1px] tabular-nums opacity-[0.68]"
    style={{ color: accent }}
  >
    {children}
  </span>
);

/**
 * Thirty two bars that light up as the track plays, and a range input
 * laid invisibly over them so the thing you can see is also the thing
 * you can drag. The app's VU meter is a real scrubber too.
 */
function VuRail({
  done,
  accent,
  max,
  onSeek,
}: {
  done: number;
  accent: string;
  max: number;
  onSeek: (to: number) => void;
}) {
  const bars = 32;

  return (
    <span className="relative h-5 flex-1">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 flex h-2 -translate-y-1/2 justify-center gap-[2px]"
      >
        {Array.from({ length: bars }, (_, at) => (
          <span
            key={at}
            className="h-2 w-1"
            style={{
              backgroundColor: at / bars < done ? accent : H.plasticPressed,
            }}
          />
        ))}
      </span>
      <input
        type="range"
        min={0}
        max={max || 0}
        step={1}
        value={Math.min(done * (max || 0), max || 0)}
        onChange={(e) => onSeek(Number(e.target.value))}
        disabled={!max}
        aria-label="Position"
        className="absolute inset-0 w-full cursor-pointer opacity-0"
      />
    </span>
  );
}

function Key({
  label,
  children,
  onClick,
  disabled,
  primary,
  lit,
  on,
}: {
  label: string;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  lit?: string;
  on?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`grid h-[49px] place-items-center overflow-hidden rounded-[2px] border transition-transform active:translate-y-px disabled:opacity-40 ${
        primary ? "w-[58px]" : "w-[52px]"
      }`}
      style={{
        backgroundColor: primary ? H.plasticRaised : H.plastic,
        borderTopColor: H.bevelMedium,
        borderLeftColor: H.bevelLight,
        borderRightColor: H.bevelDark,
        borderBottomColor: H.bevelDark,
        color: H.fadedPrint,
      }}
    >
      <span
        aria-hidden
        className="mb-[3px] size-1.5 rounded-full"
        style={{
          backgroundColor: on ? (lit ?? H.pink) : H.deadPrint,
          opacity: on ? 1 : 0.26,
        }}
      />
      {children}
      <span
        aria-hidden
        className="mt-px text-[8px] font-black tracking-[2px]"
        style={{ color: H.deadPrint }}
      >
        {label}
      </span>
    </button>
  );
}

const Camera = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-[21px]">
    <rect x="2" y="6.5" width="13" height="11" rx="2.4" fill="currentColor" />
    <path d="M16.5 10.5l5-3v9l-5-3z" fill="currentColor" />
  </svg>
);

const Share = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5">
    <path
      d="M12 3v12M12 3l-4 4M12 3l4 4M5 14v5.5h14V14"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);
