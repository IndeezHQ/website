import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Somebody's saved songs.
 *
 * The argument is the assertion that matters: `get_liked_songs` takes a
 * **profile** id, not a user id. Passing the user's id finds nothing and
 * looks exactly like an empty library, so it would ship.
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

const load = () => import("./library");

const row = {
  song_id: "s-1",
  title: "Milk",
  artist_name: "Garden Centre",
  artist_profile_id: "p-9",
  artwork_key: "artwork/s-1/cover.jpg",
  label_name: "Bruised Tongue",
};

describe("getLibrary", () => {
  it("asks for a profile's likes, not a user's", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getLibrary } = await load();
    await getLibrary("p-1");

    expect(rpc).toHaveBeenCalledWith("get_liked_songs", {
      p_profile_id: "p-1",
    });
  });

  it("never reaches for the one being retired", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getLibrary } = await load();
    await getLibrary("p-1");

    expect(rpc.mock.calls.map(([name]) => name)).not.toContain(
      "get_saved_tracks"
    );
  });

  it("maps the row into something the player can hold", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getLibrary } = await load();

    await expect(getLibrary("p-1")).resolves.toEqual([
      {
        songId: "s-1",
        title: "Milk",
        artistName: "Garden Centre",
        artistProfileId: "p-9",
        artworkKey: "artwork/s-1/cover.jpg",
        labelName: "Bruised Tongue",
      },
    ]);
  });

  it("drops a row with nothing to show", async () => {
    rpc.mockResolvedValue({
      data: [row, { song_id: "", title: "" }, { song_id: "s-2" }],
      error: null,
    });
    const { getLibrary } = await load();
    await expect(getLibrary("p-1")).resolves.toHaveLength(1);
  });

  it("is empty rather than broken when the session has gone", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: "not_authenticated" },
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    const { getLibrary } = await load();
    await expect(getLibrary("p-1")).resolves.toEqual([]);
    // An expired session is ordinary and the page redirects for it.
    expect(error).not.toHaveBeenCalled();
  });

  it("asks nothing without a profile to ask about", async () => {
    const { getLibrary } = await load();
    await expect(getLibrary("")).resolves.toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
  });
});
