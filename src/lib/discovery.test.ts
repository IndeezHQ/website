import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The Discovery deck.
 *
 * Two things that would ship quietly: asking with a user id instead of
 * a profile id, which looks exactly like an empty feed, and reordering
 * what comes back, which throws away the ranking without anybody
 * noticing it happened.
 */

const rpc = vi.fn();

vi.mock("./supabase/server", () => ({
  createClient: async () => ({ rpc }),
  isConfigured: () => true,
}));

afterEach(() => {
  vi.resetModules();
  rpc.mockReset();
  vi.restoreAllMocks();
});

const load = () => import("./discovery");

const row = (n: number) => ({
  song_id: `s-${n}`,
  title: `Song ${n}`,
  artist_name: `Artist ${n}`,
  artist_profile_id: `p-${n}`,
  artwork_key: `artwork/s-${n}.jpg`,
  label_name: null,
});

describe("getDiscoveryFeed", () => {
  it("asks for a profile's feed, not a user's", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getDiscoveryFeed, DECK_SIZE } = await load();
    await getDiscoveryFeed("p-1");

    expect(rpc).toHaveBeenCalledWith("get_discovery_feed", {
      p_profile_id: "p-1",
      p_limit: DECK_SIZE,
      p_exclude: [],
    });
  });

  it("passes on what has already been seen this session", async () => {
    // A reaction and a refill can cross in flight, and a card you have
    // just judged coming straight back reads as a broken feed.
    rpc.mockResolvedValue({ data: [], error: null });
    const { getDiscoveryFeed } = await load();
    await getDiscoveryFeed("p-1", ["s-1", "s-2"]);

    expect(rpc.mock.calls[0][1].p_exclude).toEqual(["s-1", "s-2"]);
  });

  it("keeps the server's order, which is the recommendation", async () => {
    rpc.mockResolvedValue({ data: [row(3), row(1), row(2)], error: null });
    const { getDiscoveryFeed } = await load();

    await expect((await getDiscoveryFeed("p-1")).map((t) => t.songId)).toEqual([
      "s-3",
      "s-1",
      "s-2",
    ]);
  });

  it("maps a row into the shape the player already plays", async () => {
    // Same as get_liked_songs minus liked_at, so a card flows into the
    // existing audio and artwork wiring untouched.
    rpc.mockResolvedValue({ data: [row(1)], error: null });
    const { getDiscoveryFeed } = await load();

    await expect(getDiscoveryFeed("p-1")).resolves.toEqual([
      {
        songId: "s-1",
        title: "Song 1",
        artistName: "Artist 1",
        artistProfileId: "p-1",
        artworkKey: "artwork/s-1.jpg",
        labelName: null,
      },
    ]);
  });

  it("is caught up, not broken, when there is nothing left", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getDiscoveryFeed } = await load();
    await expect(getDiscoveryFeed("p-1")).resolves.toEqual([]);
  });

  it("asks nothing without a profile", async () => {
    const { getDiscoveryFeed } = await load();
    await expect(getDiscoveryFeed("")).resolves.toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
  });
});
