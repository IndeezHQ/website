"use client";

import { useRef } from "react";

import { Transport } from "../transport-icons";

import { MP4, WHEEL } from "@/lib/player-chrome";

/**
 * A click wheel: a silver ring with printed labels and a centre button.
 *
 * Two inputs over one ring. The four labels and the centre are taps,
 * and dragging **around** the ring scrubs, the way the real thing
 * scrolled. One full turn is forty five seconds of audio.
 *
 * Deliberately not themed. The profile's colour is on the body and the
 * progress line; a wheel in it would be a different object.
 *
 * The two inputs share a surface, so a tap has to survive a wobble and
 * a drag has to not fire the button it started on. The ring owns the
 * pointer and the buttons check, on click, whether a scrub happened:
 * the alternative is a dead zone where neither works.
 */
export function Mp4ClickWheel({
  size,
  playing,
  position,
  duration,
  onToggle,
  onPrevious,
  onNext,
  onMenu,
  onScrubPreview,
  onScrubCommit,
}: {
  size: number;
  playing: boolean;
  position: number;
  duration: number;
  onToggle: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onMenu: () => void;
  /** Live, while turning. Null when the turn ends. */
  onScrubPreview: (seconds: number | null) => void;
  onScrubCommit: (seconds: number) => void;
}) {
  const ring = useRef<HTMLDivElement>(null);
  const turn = useRef({
    from: 0,
    last: 0,
    total: 0,
    at: 0,
    startX: 0,
    startY: 0,
    scrubbed: false,
  });

  /** Where the pointer is on the ring, as an angle from its centre. */
  const angleAt = (event: React.PointerEvent) => {
    const box = ring.current?.getBoundingClientRect();
    if (!box) return 0;
    return Math.atan2(
      event.clientY - (box.top + box.height / 2),
      event.clientX - (box.left + box.width / 2)
    );
  };

  const down = (event: React.PointerEvent) => {
    turn.current = {
      from: position,
      last: angleAt(event),
      total: 0,
      at: position,
      startX: event.clientX,
      startY: event.clientY,
      scrubbed: false,
    };
    ring.current?.setPointerCapture(event.pointerId);
  };

  const move = (event: React.PointerEvent) => {
    if (!ring.current?.hasPointerCapture(event.pointerId)) return;

    const run = turn.current;
    /* Measured from where the pointer went down, not from `movementX`:
       that is zero for a synthesised event and not reported the same
       way everywhere, so a wheel that worked by hand could be silently
       dead under a test or a stylus. */
    if (!run.scrubbed) {
      const far =
        Math.abs(event.clientX - run.startX) +
        Math.abs(event.clientY - run.startY);
      if (far < MP4.scrubThresholdPx) return;
      run.scrubbed = true;
      /* The angle at the moment it became a scrub, so the first step
         is not the whole distance from the press. */
      run.last = angleAt(event);
    }
    if (duration <= 0) return;

    const now = angleAt(event);
    /* The shortest way round, so crossing the seam at the top is not
       read as a whole turn backwards. */
    run.total += wrap(now - run.last);
    run.last = now;

    const seconds = Math.max(
      0,
      Math.min(
        duration,
        run.from + (run.total / (Math.PI * 2)) * MP4.secondsPerRevolution
      )
    );
    run.at = seconds;
    onScrubPreview(seconds);
  };

  const up = (event: React.PointerEvent) => {
    const run = turn.current;
    ring.current?.releasePointerCapture(event.pointerId);

    if (run.scrubbed && duration > 0 && run.total !== 0) {
      onScrubCommit(run.at);
    }
    onScrubPreview(null);
  };

  /* A drag that ended on a label must not also press it. The flag is
     cleared on the next pointerdown, so the following tap is a tap. */
  const tap = (run: () => void) => () => {
    if (!turn.current.scrubbed) run();
  };

  const centre = size * MP4.centreButton;
  const label = {
    position: "absolute" as const,
    color: WHEEL.label,
    display: "grid",
    placeItems: "center",
  };

  return (
    <div
      className="relative touch-none select-none"
      style={{ width: size, height: size }}
    >
      <div
        ref={ring}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{
          backgroundColor: WHEEL.face,
          backgroundImage:
            "linear-gradient(#ffffff 0%, #ededf0 55%, #dcdce1 100%)",
          border: `1px solid ${WHEEL.rim}`,
          boxShadow: "0 4px 10px rgba(0,0,0,0.22)",
        }}
      >
        {/* A faint inner rim, so the dish has an edge. */}
        <span
          className="absolute rounded-full"
          style={{
            inset: `${size * 0.04}px`,
            border: "1px solid rgba(255,255,255,0.7)",
          }}
        />
      </div>

      <button
        type="button"
        onClick={tap(onMenu)}
        aria-label="Menu"
        style={{
          ...label,
          top: 0,
          left: size * 0.3,
          width: size * 0.4,
          height: size * 0.29,
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 2,
          paddingTop: size * 0.06,
          alignItems: "start",
        }}
      >
        MENU
      </button>

      <button
        type="button"
        onClick={tap(onPrevious)}
        aria-label="Previous"
        style={{
          ...label,
          left: 0,
          top: size * 0.3,
          width: size * 0.29,
          height: size * 0.4,
        }}
      >
        <Transport name="previous" className="size-[22px]" />
      </button>

      <button
        type="button"
        onClick={tap(onNext)}
        aria-label="Next"
        style={{
          ...label,
          right: 0,
          top: size * 0.3,
          width: size * 0.29,
          height: size * 0.4,
        }}
      >
        <Transport name="next" className="size-[22px]" />
      </button>

      <button
        type="button"
        onClick={tap(onToggle)}
        aria-label={playing ? "Pause" : "Play"}
        style={{
          ...label,
          bottom: 0,
          left: size * 0.3,
          width: size * 0.4,
          height: size * 0.29,
        }}
      >
        <PlayPauseMark />
      </button>

      {/* The centre: the primary control, and the one you press without
          looking. */}
      <button
        type="button"
        onClick={tap(onToggle)}
        aria-label={playing ? "Pause" : "Play"}
        aria-pressed={playing}
        className="absolute grid place-items-center rounded-full"
        style={{
          top: (size - centre) / 2,
          left: (size - centre) / 2,
          width: centre,
          height: centre,
          backgroundColor: WHEEL.button,
          backgroundImage:
            "linear-gradient(#f7f7f9 0%, #e0e0e4 60%, #d2d2d7 100%)",
          border: `1px solid ${WHEEL.buttonRim}`,
          boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
          color: WHEEL.buttonGlyph,
        }}
      >
        <Transport name={playing ? "pause" : "play"} className="size-[22px]" />
      </button>
    </div>
  );
}

/**
 * The printed play/pause mark, as one glyph.
 *
 * Two icons side by side will not do it. Each transport icon is a
 * shape inside a square box with a third of that box empty on either
 * side, so two of them an apparent hair apart sit a long way apart on
 * the wheel. On the real thing it is one mark: a triangle and two bars
 * almost touching.
 */
const PlayPauseMark = () => (
  <svg
    viewBox="0 0 24 14"
    aria-hidden
    className="h-[11px] w-[19px]"
    fill="currentColor"
  >
    <path d="M0 0.5v13L11 7z" />
    <rect x="14.5" y="0.5" width="3.6" height="13" rx="0.6" />
    <rect x="20.4" y="0.5" width="3.6" height="13" rx="0.6" />
  </svg>
);

const TWO_PI = Math.PI * 2;

/** The shortest signed way between two angles. */
function wrap(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= TWO_PI;
  while (d < -Math.PI) d += TWO_PI;
  return d;
}
