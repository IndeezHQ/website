import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Discovery } from "./discovery";

import type { Identity } from "@/lib/identity";
import type { Track } from "@/lib/track";

/**
 * The deck, and the one rule in it that matters.
 *
 * A reaction is permanent until undone and takes a song out of this
 * profile's discovery for good. Skipping a card is not a reaction. The
 * two are a button apart and wiring them together would burn through
 * somebody's feed without them ever having said anything, which is
 * exactly the kind of thing nobody reports because it just looks like
 * running out of music.
 */

const reactToSong = vi.fn();
const refillDeck = vi.fn();
const undoLike = vi.fn();
const resolveStreams = vi.fn();
const getArtwork = vi.fn();
const logPlay = vi.fn();

vi.mock("./discovery-actions", () => ({
  reactToSong: (p: string, s: string, r: string) => reactToSong(p, s, r),
  refillDeck: (p: string, e: string[]) => refillDeck(p, e),
  undoLike: (p: string, s: string) => undoLike(p, s),
}));

vi.mock("./actions", () => ({
  resolveStreams: (ids: string[]) => resolveStreams(ids),
  getArtwork: (id: string) => getArtwork(id),
  logPlay: (id: string) => logPlay(id),
}));

const PROFILE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

const card = (songId: string, title: string): Track => ({
  songId,
  title,
  artistName: "Somebody",
  artistProfileId: null,
  artworkKey: null,
  labelName: null,
});

const deck = [card(A, "First One"), card(B, "Second One")];

beforeEach(() => {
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
  reactToSong.mockResolvedValue({ ok: true });
  undoLike.mockResolvedValue({ ok: true });
  refillDeck.mockResolvedValue([]);
});

afterEach(() => {
  /*
   * Cleared, not reset. A card's URL resolve is still in flight when a
   * test ends, and mockReset strips the implementation out from under
   * it: the promise then resolves to undefined and the engine throws
   * into the next test's run as an unhandled rejection. Clearing keeps
   * the behaviour and drops only the call history.
   */
  for (const m of [
    reactToSong,
    refillDeck,
    undoLike,
    resolveStreams,
    getArtwork,
    logPlay,
  ]) {
    m.mockClear();
  }
  vi.restoreAllMocks();
});

const IDENTITY = {
  profileId: PROFILE,
  type: "fan",
  displayName: "You",
} as unknown as Identity;

const show = (first = deck) =>
  render(
    <Discovery
      profileId={PROFILE}
      first={first}
      accent="#E84B8A"
      identities={[IDENTITY]}
    />
  );

describe("a verdict", () => {
  it("sends pass for a dislike, because the enum has no dislike", async () => {
    // 'dislike' and 'skip' are both refused by song_reaction.
    show();
    fireEvent.click(screen.getByLabelText("Dislike"));

    await waitFor(() =>
      expect(reactToSong).toHaveBeenCalledWith(PROFILE, A, "pass")
    );
  });

  it("sends like for a like", async () => {
    show();
    fireEvent.click(screen.getByLabelText("Like"));

    await waitFor(() =>
      expect(reactToSong).toHaveBeenCalledWith(PROFILE, A, "like")
    );
  });

  it("moves on to the next card", async () => {
    show();
    fireEvent.click(screen.getByLabelText("Like"));
    expect(await screen.findByText("Second One")).toBeInTheDocument();
  });

  it("offers to take a like back, and does", async () => {
    show();
    fireEvent.click(screen.getByLabelText("Like"));

    const undo = await screen.findByRole("button", { name: "Undo" });
    fireEvent.click(undo);

    await waitFor(() => expect(undoLike).toHaveBeenCalledWith(PROFILE, A));
  });

  it("offers no undo for a pass, because there is no RPC for one", async () => {
    show();
    fireEvent.click(screen.getByLabelText("Dislike"));

    expect(await screen.findByText(/will not come round again/i)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("stays put and says so when the write fails", async () => {
    reactToSong.mockResolvedValue({ ok: false, error: "That did not save." });
    show();
    fireEvent.click(screen.getByLabelText("Like"));

    expect(await screen.findByText("That did not save.")).toBeVisible();
    // Still on the first card: a verdict that did not land must not
    // look like one that did.
    expect(screen.getByText("First One")).toBeInTheDocument();
  });
});

describe("skipping", () => {
  it("tells the server nothing at all", async () => {
    /*
     * The whole point. Next turns the deck; it is not a judgement, and
     * the song comes round again. If this ever starts calling
     * react_to_song, somebody's feed empties itself.
     */
    show();
    fireEvent.click(screen.getByLabelText("Next"));

    await waitFor(() => expect(screen.getByText("Second One")).toBeVisible());
    expect(reactToSong).not.toHaveBeenCalled();
  });
});

describe("refilling", () => {
  it("asks for more as the deck runs down, excluding what was shown", async () => {
    refillDeck.mockResolvedValue([
      card("33333333-3333-4333-8333-333333333333", "Third"),
    ]);
    show();

    fireEvent.click(screen.getByLabelText("Like"));
    await waitFor(() => expect(refillDeck).toHaveBeenCalled());

    const [profile, exclude] = refillDeck.mock.calls[0];
    expect(profile).toBe(PROFILE);
    expect(exclude).toEqual([A, B]);
  });

  it("says caught up rather than nothing when the feed is empty", () => {
    show([]);
    expect(screen.getByText(/all caught up/i)).toBeVisible();
  });
});
