import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getProfileCard } from "./profile-card";

/**
 * A profile as a stranger sees it.
 *
 * Read from the `profile-card` edge function, not the RPC, because only
 * the function can sign the avatar and banner. The test that matters is
 * that a storage key never escapes as an image source: a key renders as a
 * broken image on every shared profile, and it would look like a CDN
 * problem rather than the wrong field.
 */

const ENV = {
  url: "https://example.supabase.co",
  key: "anon-key",
};

const theme = {
  colors: { text: "#FFFFFF", accent: "#E84B8A", background: "#07070A" },
  font: null,
  overlay: null,
  photo: { shape: "circle", frame: null },
};

const card = {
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
  banner_key: "u/banners-1.jpeg",
  avatar_url: "https://example.supabase.co/storage/v1/object/sign/avatars/u/a",
  banner_url: "https://example.supabase.co/storage/v1/object/sign/banners/u/b",
};

const ok = (body: unknown) =>
  ({ ok: true, json: async () => body }) as Response;

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", ENV.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", ENV.key);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("getProfileCard", () => {
  it("always carries a theme, even when the profile set none", async () => {
    // Every sub-object of theme_config is optional, and so is the whole
    // thing. The page should never have to ask whether it is there.
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      ok({ ...card, theme_config: undefined })
    );
    await expect(getProfileCard("thewindmill")).resolves.toMatchObject({
      theme,
    });
  });

  it("returns the card, with the signed image urls", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(ok(card));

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
      avatarUrl: card.avatar_url,
      bannerUrl: card.banner_url,
      theme,
    });
  });

  it("asks the edge function, with the anon key", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(ok(card));
    await getProfileCard("  @TheWindmill ");

    const [url, init] = spy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${ENV.url}/functions/v1/profile-card?handle=thewindmill`);
    expect(init.headers).toMatchObject({ apikey: ENV.key });
  });

  it("never lets a storage key out as an image source", async () => {
    // A key is not fetchable by anyone logged out. Rendering one looks
    // like a broken CDN rather than the wrong field being read.
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      ok({ ...card, avatar_url: undefined, banner_url: undefined })
    );
    const got = await getProfileCard("thewindmill");

    expect(got?.avatarUrl).toBeNull();
    expect(JSON.stringify(got)).not.toContain("avatars-1.jpeg");
  });

  it("treats a 404 as a handle nobody holds", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: false } as Response);
    await expect(getProfileCard("nobody")).resolves.toBeNull();
  });

  it("returns nothing rather than throwing when the network fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    await expect(getProfileCard("thewindmill")).resolves.toBeNull();
  });

  it("returns nothing on a body that is not json", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => {
        throw new SyntaxError("nope");
      },
    } as unknown as Response);
    await expect(getProfileCard("thewindmill")).resolves.toBeNull();
  });

  it("returns nothing rather than half a profile", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      ok({ ...card, handle: null })
    );
    await expect(getProfileCard("x")).resolves.toBeNull();
  });

  it("asks nothing at all for an empty handle", async () => {
    // The function answers 400 for this. No reason to make the trip.
    const spy = vi.spyOn(globalThis, "fetch");
    await expect(getProfileCard("@")).resolves.toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it("returns nothing when the site has no Supabase configuration", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const spy = vi.spyOn(globalThis, "fetch");
    await expect(getProfileCard("thewindmill")).resolves.toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it("copes with a follower count arriving as text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      ok({ ...card, follower_count: "1284" })
    );
    await expect(getProfileCard("x")).resolves.toMatchObject({
      followerCount: 1284,
    });
  });
});
