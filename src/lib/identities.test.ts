import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The profiles a signed in person may act as.
 *
 * The role check is the one that matters. `update_profile` enforces it in
 * Postgres, so getting it wrong here cannot leak anything, but it decides
 * whether somebody is shown a form that will refuse them on submit.
 */

const rpc = vi.fn();
const createSignedUrl = vi.fn();

vi.mock("./supabase/server", () => ({
  createClient: async () => ({
    rpc,
    storage: { from: () => ({ createSignedUrl }) },
  }),
  isConfigured: () => true,
}));

afterEach(() => {
  vi.resetModules();
  rpc.mockReset();
  createSignedUrl.mockReset();
  vi.restoreAllMocks();
});

const row = {
  profile_id: "p-1",
  type: "venue",
  display_name: "The Windmill",
  handle: "windmill",
  bio: "Brixton.",
  avatar_key: "avatars/a.jpg",
  banner_key: null,
  location: "London",
  my_role: "owner",
  member_count: 3,
  genres: ["Indie", "Post-punk"],
  website: "https://example.com",
  capacity: 150,
};

const load = () => import("./identities");

describe("getMyIdentities", () => {
  it("maps the rpc into something the form can use", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getMyIdentities } = await load();

    await expect(getMyIdentities()).resolves.toEqual([
      {
        profileId: "p-1",
        type: "venue",
        displayName: "The Windmill",
        handle: "windmill",
        bio: "Brixton.",
        location: "London",
        website: "https://example.com",
        genres: ["Indie", "Post-punk"],
        capacity: 150,
        avatarKey: "avatars/a.jpg",
        bannerKey: null,
        avatarUrl: null,
        bannerUrl: null,
        myRole: "owner",
        theme: {
          colors: {
            text: "#FFFFFF",
            accent: "#E84B8A",
            background: "#07070A",
          },
          font: null,
          overlay: null,
          photo: { shape: "circle", frame: null },
        },
        themeRaw: {},
      },
    ]);
    expect(rpc).toHaveBeenCalledWith("get_my_identities");
  });

  it("says nothing when nobody is signed in", async () => {
    // not_authenticated is the gate working, not an incident.
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ error: { message: "not_authenticated" } });
    const { getMyIdentities } = await load();

    await expect(getMyIdentities()).resolves.toEqual([]);
    expect(logged).not.toHaveBeenCalled();
  });

  it("but says something when the call genuinely breaks", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ error: { message: "deadlock detected" } });
    const { getMyIdentities } = await load();

    await expect(getMyIdentities()).resolves.toEqual([]);
    expect(logged).toHaveBeenCalled();
  });

  it("defaults genres to a list rather than null", async () => {
    rpc.mockResolvedValue({ data: [{ ...row, genres: null }], error: null });
    const { getMyIdentities } = await load();
    expect((await getMyIdentities())[0].genres).toEqual([]);
  });
});

describe("getIdentity", () => {
  it("finds one you can act as, and signs its pictures for the editor", async () => {
    // The buckets are private, so the form cannot preview what is already
    // set without a signature of its own.
    rpc.mockResolvedValue({ data: [row], error: null });
    createSignedUrl.mockResolvedValue({
      data: { signedUrl: "https://signed/a.jpg" },
    });
    const { getIdentity } = await load();

    await expect(getIdentity("p-1")).resolves.toMatchObject({
      displayName: "The Windmill",
      avatarUrl: "https://signed/a.jpg",
    });
  });

  it("still returns the profile when a picture will not sign", async () => {
    // A missing object should not take the whole edit form down with it.
    rpc.mockResolvedValue({ data: [row], error: null });
    createSignedUrl.mockResolvedValue({ data: null });
    const { getIdentity } = await load();

    await expect(getIdentity("p-1")).resolves.toMatchObject({
      displayName: "The Windmill",
      avatarUrl: null,
    });
  });

  it("returns nothing for a profile that is not yours", async () => {
    // Looked up in the list, so an id you have no role on is simply absent.
    // There is no request that could be tampered with to reach it.
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getIdentity } = await load();
    await expect(getIdentity("someone-elses")).resolves.toBeNull();
  });
});
