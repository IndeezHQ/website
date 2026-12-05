import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * A profile as a stranger sees it.
 *
 * The forward-compatibility test is the one worth keeping. The RPC returns
 * storage keys today and an anonymous caller cannot sign them, so images
 * are absent; it reads `avatar_url` anyway, so the day the backend starts
 * returning URLs the page fills in with no change here.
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

const row = {
  profile_id: "p-1",
  type: "venue",
  display_name: "The Windmill",
  handle: "thewindmill",
  bio: "Brixton.",
  location: "London",
  genres: ["Indie"],
  website: "https://example.com",
  verified: true,
  follower_count: 1284,
  avatar_key: "u/avatars-1.jpeg",
  banner_key: "u/banner-1.jpeg",
};

const load = () => import("./profile-card");

describe("getProfileCard", () => {
  it("returns what a stranger may see", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getProfileCard } = await load();

    await expect(getProfileCard("thewindmill")).resolves.toEqual({
      profileId: "p-1",
      type: "venue",
      displayName: "The Windmill",
      handle: "thewindmill",
      bio: "Brixton.",
      location: "London",
      genres: ["Indie"],
      website: "https://example.com",
      verified: true,
      followerCount: 1284,
      avatarUrl: null,
      bannerUrl: null,
    });
  });

  it("shows images the moment the backend returns urls instead of keys", async () => {
    rpc.mockResolvedValue({
      data: [
        {
          ...row,
          avatar_url: "https://x/a.jpg",
          banner_url: "https://x/b.jpg",
        },
      ],
      error: null,
    });
    const { getProfileCard } = await load();
    await expect(getProfileCard("thewindmill")).resolves.toMatchObject({
      avatarUrl: "https://x/a.jpg",
      bannerUrl: "https://x/b.jpg",
    });
  });

  it("never passes a storage key off as an image url", async () => {
    // A key is not fetchable by anyone who is not signed in. Rendering one
    // would be a broken image on every shared profile.
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getProfileCard } = await load();
    const card = await getProfileCard("thewindmill");

    expect(card?.avatarUrl).toBeNull();
    expect(JSON.stringify(card)).not.toContain("avatars-1.jpeg");
  });

  it("tidies the handle before asking", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getProfileCard } = await load();
    await getProfileCard("  @TheWindmill ");

    expect(rpc).toHaveBeenCalledWith("get_public_profile_card", {
      p_handle: "thewindmill",
    });
  });

  it("returns nothing for a handle that is not there", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getProfileCard } = await load();
    await expect(getProfileCard("nobody")).resolves.toBeNull();
  });

  it("returns nothing rather than half a profile", async () => {
    rpc.mockResolvedValue({ data: [{ ...row, handle: null }], error: null });
    const { getProfileCard } = await load();
    await expect(getProfileCard("x")).resolves.toBeNull();
  });

  it("asks nothing at all for an empty handle", async () => {
    const { getProfileCard } = await load();
    await expect(getProfileCard("@")).resolves.toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("copes with a follower count arriving as text", async () => {
    rpc.mockResolvedValue({
      data: [{ ...row, follower_count: "1284" }],
      error: null,
    });
    const { getProfileCard } = await load();
    await expect(getProfileCard("x")).resolves.toMatchObject({
      followerCount: 1284,
    });
  });
});
