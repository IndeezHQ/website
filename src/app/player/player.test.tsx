import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Player } from "./player";

import type { Identity } from "@/lib/identity";
import type { Track } from "@/lib/track";

/**
 * What counts as a play.
 *
 * The number this decides is the one artists get paid and ranked on,
 * and every way of getting it wrong is silent: nobody notices a count
 * that is 20% high. So the rules are pinned here rather than left to
 * the code reading correctly.
 */

const resolveStreams = vi.fn();
const getArtwork = vi.fn();
const logPlay = vi.fn();

vi.mock("./actions", () => ({
  resolveStreams: (ids: string[]) => resolveStreams(ids),
  getArtwork: (id: string) => getArtwork(id),
  logPlay: (id: string) => logPlay(id),
}));

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

const track = (songId: string, title: string): Track => ({
  songId,
  title,
  artistName: "Somebody",
  artistProfileId: null,
  artworkKey: null,
  labelName: null,
});

const tracks = [track(A, "First One"), track(B, "Second One")];

beforeEach(() => {
  // jsdom has no media stack at all, so the element is given just
  // enough of one to be driven.
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

  resolveStreams.mockResolvedValue({
    urls: [
      { songId: A, url: "https://s3/a.mp3" },
      { songId: B, url: "https://s3/b.mp3" },
    ],
    expiresAt: Date.now() + 290_000,
  });
  getArtwork.mockResolvedValue(null);
});

afterEach(() => {
  // Cleared, not reset: a resolve can still be in flight when a test
  // ends, and stripping the implementation out from under it turns
  // into an unhandled rejection inside the next one.
  resolveStreams.mockClear();
  getArtwork.mockClear();
  logPlay.mockClear();
  vi.restoreAllMocks();
});

const audio = () => document.querySelector("audio") as HTMLAudioElement;

const IDENTITY = {
  profileId: "p-1",
  type: "fan",
  displayName: "You",
} as unknown as Identity;

const show = (queue = tracks) =>
  render(
    <Player
      tracks={queue}
      profileId="p-1"
      accent="#E84B8A"
      identities={[IDENTITY]}
    />
  );

/** Wait until the given file is actually on the element. */
const cued = (file: string) =>
  waitFor(() => expect(audio().src).toContain(file));

const next = () => fireEvent.click(screen.getByLabelText("Next"));

/** Skin and background live behind the hamburger, as in the app. */
const openOptions = () =>
  fireEvent.click(screen.getByRole("button", { name: "Player options" }));

describe("the play count", () => {
  it("is not written when a track is cued, only when it starts", async () => {
    show();
    await cued("a.mp3");

    // Resolved, loaded, about to play. Still not a play.
    expect(logPlay).not.toHaveBeenCalled();

    fireEvent.playing(audio());
    expect(logPlay).toHaveBeenCalledExactlyOnceWith(A);
  });

  it("is written once however often playback resumes", async () => {
    // Scrubbing fires `playing` again, and so does every unpause. One
    // listen is one play.
    show();
    await cued("a.mp3");

    fireEvent.playing(audio());
    fireEvent.pause(audio());
    fireEvent.playing(audio());
    fireEvent.playing(audio());

    expect(logPlay).toHaveBeenCalledExactlyOnceWith(A);
  });

  it("is not written for a track skipped before it started", async () => {
    show();
    await cued("a.mp3");

    next();
    await cued("b.mp3");
    fireEvent.playing(audio());

    // The second one played. The first never made a sound.
    expect(logPlay).toHaveBeenCalledExactlyOnceWith(B);
  });

  it("counts a track again after moving away and back", async () => {
    // The guard is the current song, not a history. Putting something
    // on twice is two listens.
    show();
    await cued("a.mp3");
    fireEvent.playing(audio());

    next();
    await cued("b.mp3");
    fireEvent.playing(audio());

    fireEvent.click(screen.getByLabelText("Previous"));
    await cued("a.mp3");
    fireEvent.playing(audio());

    expect(logPlay.mock.calls.map(([id]) => id)).toEqual([A, B, A]);
  });

  it("counts both when the same song sits in the queue twice", async () => {
    // Back to back, which is the case the reset exists for: without it
    // the guard still holds the song id from the track before.
    show([tracks[0], tracks[0], tracks[1]]);
    await cued("a.mp3");
    fireEvent.playing(audio());

    next();
    await waitFor(() => expect(logPlay).toHaveBeenCalledTimes(1));
    fireEvent.playing(audio());

    expect(logPlay.mock.calls.map(([id]) => id)).toEqual([A, A]);
  });
});

describe("resolving URLs", () => {
  it("warms the next track in the same call, which costs no plays", async () => {
    show();
    await cued("a.mp3");

    expect(resolveStreams).toHaveBeenCalledWith([A, B]);
    expect(logPlay).not.toHaveBeenCalled();
  });

  it("reuses a URL that is still good rather than asking again", async () => {
    show();
    await cued("a.mp3");
    fireEvent.playing(audio());

    next();
    // Both were resolved by the first call and neither has expired, so
    // the only reason to call again would be the last track's
    // prefetch, and there is no track after B.
    await cued("b.mp3");
    expect(resolveStreams).toHaveBeenCalledTimes(1);
  });

  it("asks again once they have expired, and still logs nothing", async () => {
    resolveStreams.mockResolvedValueOnce({
      urls: [{ songId: A, url: "https://s3/a.mp3" }],
      expiresAt: Date.now() - 1,
    });

    show();
    await cued("a.mp3");
    fireEvent.playing(audio());
    expect(logPlay).toHaveBeenCalledTimes(1);

    next();
    await waitFor(() => expect(resolveStreams).toHaveBeenCalledTimes(2));

    // A was expired, so it is asked for again alongside B. Refreshing
    // an expired URL must not look like a second listen.
    expect(logPlay).toHaveBeenCalledTimes(1);
  });

  it("says so rather than failing silently when nothing comes back", async () => {
    resolveStreams.mockResolvedValue({ urls: [], expiresAt: 0 });
    show();

    expect(await screen.findByText(/could not load/i)).toBeInTheDocument();
    expect(logPlay).not.toHaveBeenCalled();
  });
});

describe("a signature that runs out mid-track", () => {
  /*
   * URLs last five minutes and plenty of songs do not. The browser's
   * range request comes back 403 and the element errors, which is an
   * ordinary event rather than a failure.
   */
  it("fetches a fresh URL and carries on where it was", async () => {
    resolveStreams
      .mockResolvedValueOnce({
        urls: [{ songId: A, url: "https://s3/a.mp3?sig=first" }],
        expiresAt: Date.now() + 290_000,
      })
      .mockResolvedValueOnce({
        urls: [{ songId: A, url: "https://s3/a.mp3?sig=second" }],
        expiresAt: Date.now() + 290_000,
      });

    show();
    await cued("sig=first");
    fireEvent.playing(audio());

    Object.defineProperty(audio(), "currentTime", {
      value: 212,
      writable: true,
      configurable: true,
    });
    fireEvent.error(audio());

    await cued("sig=second");
    // A new src starts at zero, which is the thing being undone.
    audio().currentTime = 0;
    fireEvent.loadedMetadata(audio());
    expect(audio().currentTime).toBe(212);
  });

  it("does not count the song a second time for being re-resolved", async () => {
    show();
    await cued("a.mp3");
    fireEvent.playing(audio());

    fireEvent.error(audio());
    await waitFor(() => expect(resolveStreams).toHaveBeenCalledTimes(2));
    // The element starts again on a new URL, which fires `playing`.
    fireEvent.playing(audio());

    expect(logPlay).toHaveBeenCalledExactlyOnceWith(A);
  });

  it("gives up rather than spinning on a song that is really gone", async () => {
    show();
    await cued("a.mp3");

    resolveStreams.mockResolvedValue({ urls: [], expiresAt: 0 });
    fireEvent.error(audio());
    await waitFor(() => expect(resolveStreams).toHaveBeenCalledTimes(2));

    // Immediately again: inside the window, so it says so instead of
    // asking a third time.
    fireEvent.error(audio());
    expect(await screen.findByText(/could not load/i)).toBeInTheDocument();
    expect(resolveStreams).toHaveBeenCalledTimes(2);
  });
});

describe("cover art", () => {
  it("asks for the one on screen and the one after it, and no more", async () => {
    // There is no list any more, so fetching the whole queue would be
    // a round trip each for pictures nobody is looking at.
    show([
      tracks[0],
      tracks[1],
      track("33333333-3333-4333-8333-333333333333", "Third"),
    ]);

    await waitFor(() => expect(getArtwork).toHaveBeenCalledTimes(2));
    expect(getArtwork.mock.calls.map(([id]) => id)).toEqual([A, B]);
  });

  it("draws it once it arrives", async () => {
    getArtwork.mockResolvedValue("https://signed/full.jpg");
    show();

    await waitFor(() =>
      expect(
        document.querySelector("img[src='https://signed/full.jpg']")
      ).not.toBeNull()
    );
  });

  it("asks only once for a song that turns out to have no cover", async () => {
    /*
     * The answer for a song with no artwork is null, so keying off
     * "do we have a picture" would ask again on every render for ever.
     */
    getArtwork.mockResolvedValue(null);
    show();

    await waitFor(() => expect(getArtwork).toHaveBeenCalledTimes(2));
    fireEvent.playing(audio());
    next();
    await cued("b.mp3");

    expect(getArtwork).toHaveBeenCalledTimes(2);
  });
});

describe("changing the look", () => {
  it("keeps the options out of the way until asked for", () => {
    // Fourteen pills above the record is a settings screen with a
    // player at the bottom of it.
    show();

    expect(screen.queryByRole("button", { name: "Vinyl" })).toBeNull();
    openOptions();
    expect(screen.getByRole("button", { name: "Vinyl" })).toBeVisible();
  });

  it("keeps the very same audio element, still playing", async () => {
    /*
     * The thing that would be easy to break and horrible to live with:
     * put the <audio> inside a skin and every time somebody tries a
     * different one the music stops and starts from the top.
     */
    show();
    await cued("a.mp3");

    const before = audio();
    before.currentTime = 44;

    openOptions();
    fireEvent.click(screen.getByRole("button", { name: "Vinyl" }));
    expect(audio()).toBe(before);
    expect(audio().src).toContain("a.mp3");
    expect(audio().currentTime).toBe(44);

    fireEvent.click(screen.getByRole("button", { name: "Cassette" }));
    expect(audio()).toBe(before);
    expect(audio().currentTime).toBe(44);
  });

  it("does not resolve anything again for a change of chrome", async () => {
    show();
    await cued("a.mp3");
    const calls = resolveStreams.mock.calls.length;

    openOptions();
    fireEvent.click(screen.getByRole("button", { name: "Cassette" }));
    expect(resolveStreams).toHaveBeenCalledTimes(calls);
  });

  it("loads no video until somebody asks for one", async () => {
    // They run to 14MB. Nothing downloads on arrival.
    show();
    await cued("a.mp3");
    expect(document.querySelector("video")).toBeNull();

    openOptions();
    fireEvent.click(screen.getByRole("button", { name: "Television" }));
    expect(document.querySelector("video")?.getAttribute("src")).toContain(
      "televisionBG.mp4"
    );
  });
});

describe("the queue", () => {
  it("moves on by itself when a track ends", async () => {
    show();
    await cued("a.mp3");

    fireEvent.ended(audio());
    await cued("b.mp3");
  });

  it("stops at the end rather than wrapping round", async () => {
    show();
    await cued("a.mp3");
    next();
    await cued("b.mp3");

    expect(screen.getByLabelText("Next")).toBeDisabled();
    fireEvent.ended(audio());
    await cued("b.mp3");
  });

  it("offers nothing to play when nothing is saved", () => {
    show([]);
    expect(screen.getByText(/nothing saved yet/i)).toBeInTheDocument();
    expect(document.querySelector("audio")).toBeNull();
  });
});
