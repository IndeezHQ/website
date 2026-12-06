"use client";

import type { Engine } from "../use-engine";

import { Transport } from "../transport-icons";

import { RemoteImage } from "@/components/remote-image";
import { DECK, shellFor, type DeckAction } from "@/lib/player-chrome";

/**
 * A photoreal cassette, and a silver deck to drive it.
 *
 * Every shell is a photograph with the label window and both spindle
 * holes punched out of the alpha channel, which is the whole design:
 * the cover art is laid underneath and shows through the window, and
 * the reels are drawn between the two so they appear in the holes.
 * Nothing here is cut out in CSS; the plastic does it.
 *
 * The tape winds. Each reel is an annulus whose outer radius is the
 * pack of tape on it, so the left one empties and the right one fills
 * as the track plays. That is the progress bar: the cassette is the
 * scrubber, and there is a plain one under it for anyone who wants to
 * land on a particular second.
 *
 * Which shell a song gets is decided by its id, so a track keeps the
 * same cassette rather than being reshuffled between sessions.
 */
export function CassetteSkin({ engine }: { engine: Engine }) {
  const { current, cover, playing, position, duration } = engine;
  if (!current) return null;

  const shell = shellFor(current.songId);
  const { reel, label } = shell;
  const done = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div
        className="relative w-full"
        style={{ aspectRatio: `${shell.width} / ${shell.height}` }}
      >
        {/* Under the shell and clipped to the window, not to the whole
            picture: the plastic has transparent corners and edges, and
            art behind all of it spills out into a square. */}
        <div
          className="absolute overflow-hidden bg-neutral-900"
          style={{
            left: `${label.left * 100}%`,
            right: `${(1 - label.right) * 100}%`,
            top: `${label.top * 100}%`,
            bottom: `${(1 - label.bottom) * 100}%`,
          }}
        >
          <RemoteImage
            src={cover}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>

        <Reel shell={shell} x={reel.leftX} full={1 - done} playing={playing} />
        <Reel shell={shell} x={reel.rightX} full={done} playing={playing} />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={shell.src}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>

      <div className="w-full text-center">
        <p className="truncate text-base leading-tight font-semibold">
          {current.title}
        </p>
        <p className="text-muted truncate text-sm">{current.artistName}</p>
      </div>

      <Deck engine={engine} />
    </div>
  );
}

/**
 * One reel, as a pack of tape around a hub.
 *
 * `full` is how much tape is on it, 0 to 1, and the radius follows the
 * physics rather than the number: tape is wound in a flat spiral, so it
 * is the *area* of the pack that grows evenly with length. Hence
 * `r = sqrt(hub^2 + (1 - hub^2) * full)`, which puts a half empty reel
 * at 0.76 of its full radius instead of 0.5.
 *
 * Getting this wrong is not subtle once you look: a linear radius makes
 * both reels sit at almost the same size for most of a track and then
 * lurch at the end.
 */
function Reel({
  shell,
  x,
  full,
  playing,
}: {
  shell: { reel: { radius: number; y: number } };
  x: number;
  full: number;
  playing: boolean;
}) {
  const { radius, y } = shell.reel;
  /* The hub is the bare spindle, never smaller than this. */
  const hub = 0.3;
  const on = Math.max(0, Math.min(1, full));
  const pack = Math.sqrt(hub * hub + (1 - hub * hub) * on);

  return (
    /*
     * Two elements, and it has to be two.
     *
     * The hole is found by putting the element at the centre point and
     * pulling it back half its own size, which is a transform. The spin
     * is also a transform. One wins: the keyframe animates from
     * `translate(-50%, -50%)` to `rotate(360deg)`, interpolating
     * between the two, and the reel crawls diagonally down the
     * cassette while it turns. So the outer element places it and the
     * inner one, which has no transform of its own, turns.
     */
    <div
      aria-hidden
      className="absolute"
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: `${radius * 2 * 100}%`,
        aspectRatio: "1 / 1",
        transform: "translate(-50%, -50%)",
      }}
    >
      <div
        className={`h-full w-full ${playing ? "spin-reel" : "spin-reel spin-paused"}`}
      >
        <svg viewBox="-1 -1 2 2" className="h-full w-full">
          {/* The inside of the shell. Without it the label artwork shows
              up the spindle hole, which no cassette has ever done. */}
          <circle r={1} fill="#060605" />
          {/* The tape itself: brown, and lighter at the edge of the pack
              so the difference between a full reel and an empty one is
              visible rather than black on black. */}
          <circle r={pack} fill="#54412E" />
          <circle
            r={pack}
            fill="none"
            stroke="#8A6B4A"
            strokeOpacity="0.95"
            strokeWidth="0.06"
          />
          {/* The clear plastic hub, with teeth so the turn is visible. */}
          <circle r={hub} fill="#D9D5CC" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <rect
              key={deg}
              x={-0.035}
              y={-hub}
              width={0.07}
              height={hub * 0.55}
              fill="#8E8A82"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle r={hub * 0.3} fill="#6E6A63" />
        </svg>
      </div>
    </div>
  );
}

/**
 * The silver piano key transport.
 *
 * One photograph of a five key deck, so the controls are hotspots laid
 * over it at measured positions. The red key is second from the left,
 * which on a real deck is record. There is nothing to record here, so it
 * takes play and pause: it is the key the eye goes to, and that is the
 * key you want.
 */
function Deck({ engine }: { engine: Engine }) {
  const { index, tracks, playing, loading, muted, problem } = engine;

  const run: Record<DeckAction, () => void> = {
    previous: () => engine.skip(-1),
    toggle: engine.toggle,
    stop: engine.stop,
    mute: engine.mute,
    next: () => engine.skip(1),
  };

  const label: Record<DeckAction, string> = {
    previous: "Previous",
    toggle: playing ? "Pause" : "Play",
    stop: "Stop",
    mute: muted ? "Unmute" : "Mute",
    next: "Next",
  };

  /* Marked, not bare. Five identical silver keys tell nobody which one
     plays, and a photograph cannot say it for them. */
  const glyph: Record<DeckAction, React.ReactNode> = {
    previous: <Transport name="previous" className="size-full" />,
    toggle: (
      <Transport name={playing ? "pause" : "play"} className="size-full" />
    ),
    stop: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-full">
        <rect x="6" y="6" width="12" height="12" rx="1" />
      </svg>
    ),
    mute: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-full">
        <path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z" />
        {muted ? (
          <path
            d="M15.5 9.5l5 5m0-5l-5 5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          <path
            d="M15.6 9.4a3.6 3.6 0 0 1 0 5.2M18 7a7 7 0 0 1 0 10"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </svg>
    ),
    next: <Transport name="next" className="size-full" />,
  };

  const off: Record<DeckAction, boolean> = {
    previous: index === null || index === 0,
    toggle: loading || index === null,
    stop: index === null,
    mute: index === null,
    next: index === null || index >= tracks.length - 1,
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div
        className="relative w-full max-w-[320px] select-none"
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
            aria-label={label[key.action]}
            aria-pressed={
              key.action === "toggle"
                ? playing
                : key.action === "mute"
                  ? muted
                  : undefined
            }
            /* The key moves down a hair on press, which is what a piano
               key does and the only feedback a photograph can give. */
            className="absolute grid place-items-end justify-items-center rounded-[3px] pb-[12%] transition-transform active:translate-y-[2%] disabled:opacity-60"
            style={{
              left: `${key.left * 100}%`,
              width: `${(key.right - key.left) * 100}%`,
              top: `${DECK.top * 100}%`,
              height: `${(DECK.bottom - DECK.top) * 100}%`,
            }}
          >
            {/* Low on the key, where the printing is on a real deck,
                and dark because these are pale silver mouldings. */}
            <span className="block w-[34%] text-black/55">
              {glyph[key.action]}
            </span>
          </button>
        ))}
      </div>

      {problem && <p className="text-accent text-xs">{problem}</p>}
    </div>
  );
}
