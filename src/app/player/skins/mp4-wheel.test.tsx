import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Mp4ClickWheel } from "./mp4-wheel";

import { MP4 } from "@/lib/player-chrome";

/**
 * The click wheel's two inputs share one surface, and that is where it
 * can go wrong: a tap that wobbles must not scrub, and a drag that
 * ends on a label must not press it. Either failure is the kind you
 * feel rather than see.
 */

const onToggle = vi.fn();
const onPrevious = vi.fn();
const onNext = vi.fn();
const onMenu = vi.fn();
const onScrubPreview = vi.fn();
const onScrubCommit = vi.fn();

const SIZE = 200;
const CENTRE = SIZE / 2;
/** A point on the ring, at an angle measured as the wheel measures it. */
const at = (degrees: number) => {
  const r = SIZE * 0.42;
  const radians = (degrees * Math.PI) / 180;
  return {
    clientX: CENTRE + r * Math.cos(radians),
    clientY: CENTRE + r * Math.sin(radians),
  };
};

const show = (duration = 180, position = 0) =>
  render(
    <Mp4ClickWheel
      size={SIZE}
      playing={false}
      position={position}
      duration={duration}
      onToggle={onToggle}
      onPrevious={onPrevious}
      onNext={onNext}
      onMenu={onMenu}
      onScrubPreview={onScrubPreview}
      onScrubCommit={onScrubCommit}
    />
  );

const ring = () =>
  document.querySelector('div[aria-hidden="true"]') as HTMLElement;

/** Drag around the ring from one angle to another. */
const turn = (from: number, to: number, step = 10) => {
  fireEvent.pointerDown(ring(), { pointerId: 1, ...at(from) });
  const direction = to > from ? step : -step;
  for (let d = from + direction; ; d += direction) {
    const done = direction > 0 ? d >= to : d <= to;
    fireEvent.pointerMove(ring(), { pointerId: 1, ...at(done ? to : d) });
    if (done) break;
  }
};

beforeEach(() => {
  for (const m of [
    onToggle,
    onPrevious,
    onNext,
    onMenu,
    onScrubPreview,
    onScrubCommit,
  ]) {
    m.mockReset();
  }
  // jsdom has no pointer capture.
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => true);

  /*
   * And it lays nothing out, so every box is zero by zero at the
   * origin. The wheel measures the angle from the centre of its own
   * box, so without this the whole ring collapses to one point and
   * every turn reads as no turn at all.
   */
  Element.prototype.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: SIZE,
      bottom: SIZE,
      width: SIZE,
      height: SIZE,
      toJSON: () => ({}),
    }) as DOMRect;
});

describe("the rotary scrub", () => {
  it("turns one revolution into the app's forty five seconds", () => {
    show(180, 0);
    turn(-90, 270);
    fireEvent.pointerUp(ring(), { pointerId: 1, ...at(270) });

    const landed = onScrubCommit.mock.calls.at(-1)?.[0] as number;
    // Not exact: the first move past the threshold sets the origin, so
    // a little of the turn is spent getting going.
    expect(landed).toBeGreaterThan(MP4.secondsPerRevolution * 0.9);
    expect(landed).toBeLessThanOrEqual(MP4.secondsPerRevolution);
  });

  it("goes backwards when you turn it backwards", () => {
    show(180, 90);
    turn(270, -90);
    fireEvent.pointerUp(ring(), { pointerId: 1, ...at(-90) });

    expect(onScrubCommit.mock.calls.at(-1)?.[0]).toBeLessThan(90);
  });

  it("shows where it would land while turning, and stops when let go", () => {
    // The preview is what makes the wheel and the progress bar read as
    // one control rather than two.
    show(180, 0);
    turn(-90, 0);
    expect(onScrubPreview).toHaveBeenCalled();
    expect(onScrubPreview.mock.calls.at(-1)?.[0]).toBeGreaterThan(0);

    fireEvent.pointerUp(ring(), { pointerId: 1, ...at(0) });
    expect(onScrubPreview).toHaveBeenLastCalledWith(null);
  });

  it("never runs past the ends of the track", () => {
    show(30, 0);
    turn(-90, 270);
    fireEvent.pointerUp(ring(), { pointerId: 1, ...at(270) });

    const landed = onScrubCommit.mock.calls.at(-1)?.[0] as number;
    expect(landed).toBeLessThanOrEqual(30);
    expect(landed).toBeGreaterThanOrEqual(0);
  });

  it("does nothing at all on a track with no duration yet", () => {
    show(0, 0);
    turn(-90, 90);
    fireEvent.pointerUp(ring(), { pointerId: 1, ...at(90) });

    expect(onScrubCommit).not.toHaveBeenCalled();
  });
});

describe("the taps", () => {
  it("presses the label you pressed", () => {
    show();
    fireEvent.click(screen.getByLabelText("Menu"));
    fireEvent.click(screen.getByLabelText("Previous"));
    fireEvent.click(screen.getByLabelText("Next"));

    expect(onMenu).toHaveBeenCalledOnce();
    expect(onPrevious).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
  });

  it("survives a wobble, so a tap is still a tap", () => {
    // A finger is never still. A couple of pixels must not become a
    // scrub, or the wheel feels like it ignores you.
    show();
    fireEvent.pointerDown(ring(), { pointerId: 1, clientX: 100, clientY: 20 });
    fireEvent.pointerMove(ring(), { pointerId: 1, clientX: 102, clientY: 21 });
    fireEvent.pointerUp(ring(), { pointerId: 1, clientX: 102, clientY: 21 });
    fireEvent.click(screen.getByLabelText("Menu"));

    expect(onScrubCommit).not.toHaveBeenCalled();
    expect(onMenu).toHaveBeenCalledOnce();
  });

  it("does not press the label a drag happened to end on", () => {
    /*
     * Turning the wheel finishes somewhere, and that somewhere is a
     * label. Letting the click through would fire the transport every
     * time somebody scrubbed.
     */
    show();
    turn(-90, 180);
    fireEvent.pointerUp(ring(), { pointerId: 1, ...at(180) });
    fireEvent.click(screen.getByLabelText("Previous"));

    expect(onPrevious).not.toHaveBeenCalled();
    expect(onScrubCommit).toHaveBeenCalled();
  });
});
