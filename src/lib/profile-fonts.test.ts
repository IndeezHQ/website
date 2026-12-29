import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The backend's font list.
 *
 * The thing worth protecting: this is read rather than listed, so a
 * face added on the backend works here without a deploy. The old
 * arrangement hardcoded the set and drifted, which is what the
 * handover is about.
 */

vi.mock("./supabase/server", () => ({ isConfigured: () => true }));

afterEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const load = async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  return import("./profile-fonts");
};

const answers = (rows: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, json: async () => rows })
  );

const ROW = {
  id: "1",
  key: "IndeezRiot",
  storage_key: "IndeezRiot-v1.ttf",
  label: "Riot",
  sort_order: -1,
};

describe("getRemoteFonts", () => {
  it("asks the RPC as anon, which needs no login", async () => {
    // A logged out visitor looking at a profile should see the same
    // face the app shows, so this cannot require a session.
    answers([ROW]);
    const { getRemoteFonts } = await load();
    await getRemoteFonts();

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toBe("https://db.test/rest/v1/rpc/get_profile_fonts");
    expect(init.headers.apikey).toBe("anon-key");
    expect(init.method).toBe("POST");
  });

  it("builds the URL from the storage key, on the public bucket", async () => {
    answers([ROW]);
    const { getRemoteFonts } = await load();

    await expect(getRemoteFonts()).resolves.toEqual([
      {
        key: "IndeezRiot",
        label: "Riot",
        src: "https://nltkjzyrfnfeegtzkaig.supabase.co/storage/v1/object/public/profile-fonts/IndeezRiot-v1.ttf",
        format: "truetype",
      },
    ]);
  });

  it("falls back to the key when a label is missing", async () => {
    // Labels are display only and may change at any time; the key is
    // the thing that is always there.
    answers([{ ...ROW, label: null }]);
    const { getRemoteFonts } = await load();
    expect((await getRemoteFonts())[0].label).toBe("IndeezRiot");
  });

  it("drops a row with nothing to load", async () => {
    answers([ROW, { key: "Broken" }, { storage_key: "x.ttf" }, null]);
    const { getRemoteFonts } = await load();
    expect(await getRemoteFonts()).toHaveLength(1);
  });

  it("is empty rather than broken when the call fails", async () => {
    // A profile in the system face beats a profile that will not
    // render at all.
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const { getRemoteFonts } = await load();
    await expect(getRemoteFonts()).resolves.toEqual([]);
  });

  it("caches for an hour rather than asking on every page", async () => {
    answers([ROW]);
    const { getRemoteFonts } = await load();
    await getRemoteFonts();

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(init.next.revalidate).toBe(3600);
  });
});

describe("getProfileFont", () => {
  it("finds the one face a page needs", async () => {
    answers([ROW]);
    const { getProfileFont } = await load();
    expect((await getProfileFont("IndeezRiot"))?.key).toBe("IndeezRiot");
  });

  it("falls through to the faces this site hosts itself", async () => {
    answers([]);
    const { getProfileFont } = await load();
    expect((await getProfileFont("Gulax"))?.src).toBe("/fonts/Gulax.otf");
  });

  it("is null for a key nobody has a file for", async () => {
    /*
     * Not a failure. The name still goes in the font-family, the
     * browser cannot find it, and the system stack takes over, which
     * is what the app does with a face it has not got. A face added to
     * the app before it reaches the backend or this repo lands here.
     */
    answers([ROW]);
    const { getProfileFont } = await load();
    expect(await getProfileFont("AFaceNobodyShipped")).toBeNull();
    expect(await getProfileFont(null)).toBeNull();
  });
});
