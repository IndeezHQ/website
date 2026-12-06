"use client";

import { Transport } from "../transport-icons";
import { clock } from "../transport";
import type { Engine } from "../use-engine";

import { DECK, HARDWARE as H } from "@/lib/player-chrome";

/**
 * A tape deck: a brushed plate carrying a grille, a scrub line and a
 * mechanical counter, over a bank of five ribbed piano keys.
 *
 * The keys are a photograph, so everything on them is positioned from
 * the app's measured fractions of that image rather than in pixels:
 * the labels above, the icons on the key face, and the hit areas. That
 * is what keeps a label dead centre over its key at any width, and why
 * the bank's height is derived from its width by the image's real
 * ratio rather than left to `aspect-ratio`.
 *
 * Key order and wording are the app's: REW, PLAY or STOP on the red
 * one, F.FWD, BG, SHARE.
 */
export function CassetteTransport({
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

  const run: Record<string, () => void> = {
    previous: () => engine.skip(-1),
    toggle: engine.toggle,
    next: () => engine.skip(1),
    background: onBackground,
    share: onShare,
  };

  const off: Record<string, boolean> = {
    previous: index === null || index === 0,
    toggle: loading || index === null,
    next: index === null || index >= tracks.length - 1,
    background: false,
    share: !engine.current,
  };

  const glyph: Record<string, React.ReactNode> = {
    previous: <Transport name="previous" className="size-5" />,
    toggle: <Transport name={playing ? "pause" : "play"} className="size-5" />,
    next: <Transport name="next" className="size-5" />,
    background: <Camera />,
    share: <Share />,
  };

  return (
    <div
      className="overflow-hidden rounded border px-3 pt-3"
      style={{
        backgroundColor: H.deckPlate,
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.06), rgba(0,0,0,0) 50%, rgba(0,0,0,0.22))",
        borderTopColor: "#55555b",
        borderLeftColor: "#333339",
        borderRightColor: "#222226",
        borderBottomColor: "#0d0d0f",
      }}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <Grille />

        <span className="relative h-[22px] flex-1">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-sm"
            style={{ backgroundColor: H.deckRail }}
          >
            <span
              className="absolute inset-y-0 left-0 rounded-sm"
              style={{ width: `${done * 100}%`, backgroundColor: accent }}
            />
            <span
              className="absolute top-1/2 size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full border"
              style={{
                left: `${done * 100}%`,
                backgroundColor: "#e7e7ea",
                borderColor: "#5a5a60",
              }}
            />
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
            className="absolute inset-0 w-full cursor-pointer opacity-0"
          />
        </span>

        <Counter text={clock(position)} />
      </div>

      {/* Labels above the keys, from the same fractions as the keys, so
          a label always sits dead centre over its own one. */}
      <div className="relative mb-[3px] h-3">
        {DECK.keys.map((key) => (
          <span
            key={key.action}
            className="absolute truncate text-center text-[9px] font-extrabold tracking-[1px]"
            style={{
              left: `${key.left * 100}%`,
              width: `${(key.right - key.left) * 100}%`,
              color: H.deckKeyLabel,
              textShadow: "0 1px 2px rgba(0,0,0,0.5)",
            }}
          >
            {key.action === "toggle" && playing ? "STOP" : key.label}
          </span>
        ))}
      </div>

      <div
        className="relative w-full overflow-hidden rounded-[2px]"
        style={{ aspectRatio: `${DECK.width} / ${DECK.height}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={DECK.src}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {DECK.keys.map((key) => (
          <button
            key={key.action}
            type="button"
            onClick={run[key.action]}
            disabled={off[key.action]}
            aria-label={
              key.action === "toggle" ? (playing ? "Pause" : "Play") : key.label
            }
            className="absolute grid place-items-center transition active:brightness-75 disabled:opacity-40"
            style={{
              left: `${key.left * 100}%`,
              width: `${(key.right - key.left) * 100}%`,
              top: `${DECK.top * 100}%`,
              bottom: `${(1 - DECK.bottom) * 100}%`,
              color: "#ededef",
              filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.55))",
            }}
          >
            {glyph[key.action]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Slots cut into the metal, each with a bright ridge beside it. */
function Grille() {
  const slots = 9;

  return (
    <svg viewBox="0 0 42 22" aria-hidden className="h-[22px] w-[42px] shrink-0">
      <rect width="42" height="22" rx="3" fill="#26262a" />
      {Array.from({ length: slots }, (_, at) => {
        const x = 4 + (at * 34) / slots + 34 / slots / 2;
        return (
          <g key={at}>
            <rect
              x={x - 1}
              y={3}
              width={2}
              height={16}
              rx={1}
              fill="#050506"
              opacity={0.9}
            />
            <rect
              x={x + 1.4}
              y={3}
              width={0.7}
              height={16}
              fill="#6d6d73"
              opacity={0.5}
            />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * A mechanical odometer: each character in its own cell with a seam
 * through the middle, which is the split-flap look.
 */
function Counter({ text }: { text: string }) {
  return (
    <span
      className="flex shrink-0 rounded-[3px] border-t border-b p-[3px]"
      style={{
        backgroundColor: H.deckCounter,
        borderTopColor: "#000",
        borderBottomColor: "#4c4c52",
      }}
    >
      {text.split("").map((character, at) =>
        character === ":" ? (
          <span
            key={at}
            className="mx-[0.5px] text-sm font-extrabold"
            style={{ color: "#e9ddb0" }}
          >
            :
          </span>
        ) : (
          <span
            key={at}
            className="relative mx-px grid h-5 w-[13px] place-items-center overflow-hidden rounded-[2px]"
            style={{
              backgroundColor: H.deckDigit,
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.14), rgba(0,0,0,0), rgba(0,0,0,0.35))",
            }}
          >
            <span
              className="text-sm font-extrabold tabular-nums"
              style={{ color: H.deckDigitText }}
            >
              {character}
            </span>
            <span
              aria-hidden
              className="absolute inset-x-0 top-1/2 h-px"
              style={{ backgroundColor: "rgba(0,0,0,0.55)" }}
            />
          </span>
        )
      )}
    </span>
  );
}

const Camera = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5">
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
