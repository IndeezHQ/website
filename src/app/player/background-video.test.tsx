import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackgroundVideo } from "./background-video";

/**
 * The background, and the two traps in it.
 *
 * Both fail silently: the video loads, reports itself ready, and sits
 * on frame one looking like a still image that somebody chose badly.
 */

const play = vi.fn<() => Promise<void>>();
const pause = vi.fn<() => void>();
let reduced = false;

beforeEach(() => {
  play.mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause);

  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query.includes("reduce"),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  reduced = false;
  play.mockReset();
  pause.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("BackgroundVideo", () => {
  it("loads nothing at all until one is chosen", () => {
    // They run from 1.6MB to 14.3MB.
    const { container } = render(<BackgroundVideo id={null} />);
    expect(container.querySelector("video")).toBeNull();
  });

  it("starts playing, muted", () => {
    const { container } = render(<BackgroundVideo id="television" />);

    expect(container.querySelector("video")?.muted).toBe(true);
    expect(play).toHaveBeenCalled();
  });

  it("points at the file the app plays", () => {
    const { container } = render(<BackgroundVideo id="television" />);
    expect(container.querySelector("video")?.getAttribute("src")).toBe(
      "https://nltkjzyrfnfeegtzkaig.supabase.co/storage/v1/object/public/player-backgrounds/televisionBG.mp4"
    );
  });

  it("draws nothing for a background it does not have", () => {
    const { container } = render(<BackgroundVideo id="from-a-later-build" />);
    expect(container.querySelector("video")).toBeNull();
  });

  it("holds still when somebody has asked for less motion", () => {
    reduced = true;
    render(<BackgroundVideo id="television" />);

    expect(pause).toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
  });
});
