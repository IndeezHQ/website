import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Player } from "./player";

import type { Track } from "@/lib/track";

/**
 * What counts as a play.
 *
 * The number this decides is the one artists get paid and ranked on, and
 * every way of getting it wrong is silent: nobody notices a count that is
 * 20% high. So the rules are pinned here rather than left to the code
 * reading correctly.
 */

const resolveStreams = vi.fn();
const resolveArtwork = vi.fn();
const logPlay = vi.fn();

vi.mock("./actions", () => ({
  resolveStreams: (ids: string[]) => resolveStreams(ids),
  resolveArtwork: (ids: string[]) => resolveArtwork(ids),
  logPlay: (id: string) => logPlay(id),
}));

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

const tracks: Track[] = [
  {
    songId: A,
    title: "First One",
    artistName: "Someone",
    artistProfileId: null,
    artworkKey: null,
    labelName: null,
  },
  {
    songId: B,
    title: "Second One",
    artistName: "Someone Else",
    artistProfileId: null,
    artworkKey: null,
    labelName: null,
  },
];

beforeEach(() => {
  // jsdom has no media stack at all, so the element is given just enough
  // of one to be driven.
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(
    async function (this: HTMLMediaElement) {}
  );
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

  resolveStreams.mockResolvedValue({
    urls: [
      { songId: A, url: "https://s3/a.mp3" },
      { songId: B, url: "https://s3/b.mp3" },
    ],
    expiresAt: Date.now() + 290_000,
  });
  resolveArtwork.mockResolvedValue({
    urls: [{ songId: A, url: "https://signed/a-160.jpg" }],
    expiresAt: Date.now() + 3_590_000,
  });
});

afterEach(() => {
  resolveStreams.mockReset();
  resolveArtwork.mockReset();
  logPlay.mockReset();
  vi.restoreAllMocks();
});

const audio = () => document.querySelector("audio") as HTMLAudioElement;

/** Click a row and wait until its URL is actually on the element. */
const start = async (title: string, file: string) => {
  // getAllBy, because a queue may legitimately hold the same song twice.
  fireEvent.click(screen.getAllByText(title)[0]);
  await waitFor(() => expect(audio().src).toContain(file));
};

describe("the play count", () => {
  it("is not written when somebody picks a track, only when it starts", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");

    // Cued, resolved, about to play. Still not a play.
    expect(logPlay).not.toHaveBeenCalled();

    fireEvent.playing(audio());
    expect(logPlay).toHaveBeenCalledExactlyOnceWith(A);
  });

  it("is written once however often playback resumes", async () => {
    // Scrubbing fires `playing` again, and so does every unpause. One
    // listen is one play.
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");

    fireEvent.playing(audio());
    fireEvent.pause(audio());
    fireEvent.playing(audio());
    fireEvent.playing(audio());

    expect(logPlay).toHaveBeenCalledExactlyOnceWith(A);
  });

  it("is not written for a track skipped before it started", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");

    fireEvent.click(screen.getByLabelText("Next"));
    await waitFor(() => expect(audio().src).toContain("b.mp3"));
    fireEvent.playing(audio());

    // The second one played. The first never made a sound.
    expect(logPlay).toHaveBeenCalledExactlyOnceWith(B);
  });

  it("counts a track again after moving away and back", async () => {
    // The guard is the current song, not a history. Putting something on
    // twice is two listens.
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");
    fireEvent.playing(audio());

    await start("Second One", "b.mp3");
    fireEvent.playing(audio());

    await start("First One", "a.mp3");
    fireEvent.playing(audio());

    expect(logPlay.mock.calls.map(([id]) => id)).toEqual([A, B, A]);
  });
  it("counts both when the same song sits in the queue twice", async () => {
    // Back to back, which is the case the reset exists for: without it
    // the guard still holds the song id from the row before.
    render(
      <Player tracks={[tracks[0], tracks[0], tracks[1]]} profileId="p-1" />
    );
    const rows = () => screen.getAllByRole("button", { name: /First One/ });

    fireEvent.click(rows()[0]);
    await waitFor(() => expect(audio().src).toContain("a.mp3"));
    fireEvent.playing(audio());

    fireEvent.click(screen.getByLabelText("Next"));
    await waitFor(() => expect(rows()[1]).toHaveAttribute("aria-current"));
    fireEvent.playing(audio());

    expect(logPlay.mock.calls.map(([id]) => id)).toEqual([A, A]);
  });
});

describe("resolving URLs", () => {
  it("warms the next track in the same call, which costs no plays", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");

    expect(resolveStreams).toHaveBeenCalledWith([A, B]);
    expect(logPlay).not.toHaveBeenCalled();
  });

  it("reuses a URL that is still good rather than asking again", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");
    fireEvent.playing(audio());

    fireEvent.click(screen.getByLabelText("Next"));
    // Both were resolved by the first call and neither has expired, so
    // the only reason to call again would be the last track's prefetch,
    // and there is no track after B.
    await waitFor(() => expect(audio().src).toContain("b.mp3"));
    expect(resolveStreams).toHaveBeenCalledTimes(1);
  });

  it("asks again once they have expired, and still logs nothing", async () => {
    resolveStreams.mockResolvedValueOnce({
      urls: [{ songId: A, url: "https://s3/a.mp3" }],
      expiresAt: Date.now() - 1,
    });

    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");
    fireEvent.playing(audio());
    expect(logPlay).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Second One"));
    await waitFor(() => expect(resolveStreams).toHaveBeenCalledTimes(2));

    // A was expired, so it is asked for again alongside B. Refreshing an
    // expired URL must not look like a second listen.
    expect(logPlay).toHaveBeenCalledTimes(1);
  });

  it("says so rather than failing silently when nothing comes back", async () => {
    resolveStreams.mockResolvedValue({ urls: [], expiresAt: 0 });

    render(<Player tracks={tracks} profileId="p-1" />);
    fireEvent.click(screen.getByText("First One"));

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

    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "sig=first");
    fireEvent.playing(audio());

    Object.defineProperty(audio(), "currentTime", {
      value: 212,
      writable: true,
      configurable: true,
    });
    fireEvent.error(audio());

    await waitFor(() => expect(audio().src).toContain("sig=second"));
    // A new src starts at zero, which is the thing being undone.
    audio().currentTime = 0;
    fireEvent.loadedMetadata(audio());
    expect(audio().currentTime).toBe(212);
  });

  it("does not count the song a second time for being re-resolved", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");
    fireEvent.playing(audio());

    fireEvent.error(audio());
    await waitFor(() => expect(resolveStreams).toHaveBeenCalledTimes(2));
    // The element starts again on a new URL, which fires `playing` again.
    fireEvent.playing(audio());

    expect(logPlay).toHaveBeenCalledExactlyOnceWith(A);
  });

  it("gives up rather than spinning on a song that is really gone", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");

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
  it("resolves the whole list in one call, not one call per song", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);

    await waitFor(() => expect(resolveArtwork).toHaveBeenCalledTimes(1));
    expect(resolveArtwork).toHaveBeenCalledWith([A, B]);
  });

  it("survives React running the effect twice", async () => {
    /*
     * The bug this is here for: an earlier version pushed the expiry
     * forward before fetching, so React's second pass saw "already
     * done", bailed, and the first pass's answer was thrown away by its
     * own cleanup. No covers at all, and nothing in the console. A
     * browser caught it and the tests did not, because render() does
     * not double-invoke on its own.
     */
    render(
      <StrictMode>
        <Player tracks={tracks} profileId="p-1" />
      </StrictMode>
    );

    await waitFor(() =>
      expect(
        document.querySelector("img[src='https://signed/a-160.jpg']")
      ).not.toBeNull()
    );
    // Once, not twice: the flag stops the second pass refetching.
    expect(resolveArtwork).toHaveBeenCalledTimes(1);
  });

  it("shows a cover where there is one and falls back where there is not", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await waitFor(() => expect(resolveArtwork).toHaveBeenCalled());

    // A has a cover. B was omitted from the answer, which is how the
    // function says a song has none, so its row takes the fallback.
    await waitFor(() =>
      expect(
        document.querySelector("img[src='https://signed/a-160.jpg']")
      ).not.toBeNull()
    );
    expect(
      document.querySelectorAll("img[src='/brand/favicon.png']").length
    ).toBeGreaterThan(0);
  });

  it("does not ask again while the hour is still good", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await waitFor(() => expect(resolveArtwork).toHaveBeenCalledTimes(1));

    // A track change is the heartbeat, and it must not restampede.
    await start("First One", "a.mp3");
    fireEvent.click(screen.getByLabelText("Next"));
    await waitFor(() => expect(audio().src).toContain("b.mp3"));

    expect(resolveArtwork).toHaveBeenCalledTimes(1);
  });

  it("asks again once the signatures have expired", async () => {
    resolveArtwork.mockResolvedValueOnce({
      urls: [{ songId: A, url: "https://signed/old.jpg" }],
      expiresAt: Date.now() - 1,
    });

    render(<Player tracks={tracks} profileId="p-1" />);
    await waitFor(() => expect(resolveArtwork).toHaveBeenCalledTimes(1));

    await start("First One", "a.mp3");
    fireEvent.click(screen.getByLabelText("Next"));
    await waitFor(() => expect(resolveArtwork).toHaveBeenCalledTimes(2));
  });
});

describe("changing the look", () => {
  it("keeps the very same audio element, still playing", async () => {
    /*
     * The thing that would be easy to break and horrible to live with:
     * put the <audio> inside a skin and every time somebody tries a
     * different one the music stops and starts from the top. The
     * element lives above all of them for exactly this reason.
     */
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");

    const before = audio();
    before.currentTime = 44;

    fireEvent.click(screen.getByRole("button", { name: "Vinyl" }));
    expect(audio()).toBe(before);
    expect(audio().src).toContain("a.mp3");
    expect(audio().currentTime).toBe(44);

    fireEvent.click(screen.getByRole("button", { name: "Cassette" }));
    expect(audio()).toBe(before);
    expect(audio().currentTime).toBe(44);
  });

  it("does not resolve anything again for a change of chrome", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");
    const calls = resolveStreams.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: "Cassette" }));
    expect(resolveStreams).toHaveBeenCalledTimes(calls);
    expect(logPlay).not.toHaveBeenCalled();
  });

  it("loads no video until somebody asks for one", () => {
    // They run to 14MB. Nothing downloads on arrival.
    render(<Player tracks={tracks} profileId="p-1" />);
    expect(document.querySelector("video")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Television" }));
    expect(document.querySelector("video")?.getAttribute("src")).toContain(
      "televisionBG.mp4"
    );
  });
});

describe("the queue", () => {
  it("moves on by itself when a track ends", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("First One", "a.mp3");

    fireEvent.ended(audio());
    await waitFor(() => expect(audio().src).toContain("b.mp3"));
  });

  it("stops at the end rather than wrapping round", async () => {
    render(<Player tracks={tracks} profileId="p-1" />);
    await start("Second One", "b.mp3");

    expect(screen.getByLabelText("Next")).toBeDisabled();
    fireEvent.ended(audio());
    await waitFor(() => expect(audio().src).toContain("b.mp3"));
  });

  it("offers nothing to play when nothing is saved", () => {
    render(<Player tracks={[]} profileId="p-1" />);
    expect(screen.getByText(/nothing saved yet/i)).toBeInTheDocument();
    expect(document.querySelector("audio")).toBeNull();
  });
});
