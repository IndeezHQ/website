import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The server half of the player.
 *
 * The assertion that matters is which edge function gets called.
 * `songs-stream` writes a play_events row on every call, so a prefetch or
 * an expired-URL refresh through it would add plays nobody listened to.
 * Nothing about the symptom would point at this file, so it is pinned
 * here and again in tests/integrity/player.test.ts.
 */

const invoke = vi.fn();
const insert = vi.fn();
const getUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    functions: { invoke },
    from: () => ({ insert }),
    auth: { getUser },
  }),
  isConfigured: () => true,
}));

const getSongCard = vi.fn();
vi.mock("@/lib/song", () => ({ getSongCard }));

afterEach(() => {
  vi.resetModules();
  invoke.mockReset();
  insert.mockReset();
  getUser.mockReset();
  getSongCard.mockReset();
  vi.restoreAllMocks();
});

const load = () => import("./actions");

const id = (n: number) =>
  `0000000${n}-0000-4000-8000-00000000000${n}`.slice(0, 36);

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("resolveStreams", () => {
  it("asks songs-stream-batch, which records no play", async () => {
    invoke.mockResolvedValue({
      data: {
        urls: [{ song_id: A, url: "https://s3/a.mp3" }],
        expires_in: 300,
      },
      error: null,
    });

    const { resolveStreams } = await load();
    const out = await resolveStreams([A]);

    expect(invoke).toHaveBeenCalledWith("songs-stream-batch", {
      body: { song_ids: [A] },
    });
    // Never the one that logs. See the file header.
    expect(invoke.mock.calls[0][0]).not.toBe("songs-stream");
    expect(out.urls).toEqual([{ songId: A, url: "https://s3/a.mp3" }]);
  });

  it("expires a little early, so a URL is never handed over dying", async () => {
    invoke.mockResolvedValue({
      data: {
        urls: [{ song_id: A, url: "https://s3/a.mp3" }],
        expires_in: 300,
      },
      error: null,
    });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const { resolveStreams } = await load();
    const { expiresAt } = await resolveStreams([A]);

    // 300 seconds, less the ten second shade.
    expect(expiresAt).toBe(Date.parse("2026-01-01T00:04:50Z"));
  });

  it("sends each id once and never more than a batch", async () => {
    invoke.mockResolvedValue({
      data: { urls: [], expires_in: 300 },
      error: null,
    });

    const { resolveStreams } = await load();
    await resolveStreams([A, A, B]);
    expect(invoke.mock.calls[0][1].body.song_ids).toEqual([A, B]);

    invoke.mockClear();
    await resolveStreams(Array.from({ length: 40 }, (_, n) => id(n % 9)));
    expect(invoke.mock.calls[0][1].body.song_ids.length).toBeLessThanOrEqual(
      10
    );
  });

  it("drops anything that is not an id rather than passing it on", async () => {
    const { resolveStreams } = await load();
    await expect(
      resolveStreams(["../../etc/passwd", "", "not-a-uuid"])
    ).resolves.toEqual({ urls: [], expiresAt: 0 });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("returns nothing playable rather than throwing mid-listen", async () => {
    invoke.mockResolvedValue({ data: null, error: { message: "boom" } });
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { resolveStreams } = await load();
    await expect(resolveStreams([A])).resolves.toEqual({
      urls: [],
      expiresAt: 0,
    });
  });
});

describe("logPlay", () => {
  it("writes one row for the signed in user", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u-1" } } });
    insert.mockResolvedValue({ error: null });

    const { logPlay } = await load();
    await logPlay(A);

    expect(insert).toHaveBeenCalledWith({ user_id: "u-1", song_id: A });
  });

  it("writes nothing for a malformed id or a stranger", async () => {
    const { logPlay } = await load();
    await logPlay("nope");
    expect(getUser).not.toHaveBeenCalled();

    getUser.mockResolvedValue({ data: { user: null } });
    await logPlay(A);
    expect(insert).not.toHaveBeenCalled();
  });

  it("swallows a failed write, because music matters more", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u-1" } } });
    insert.mockResolvedValue({ error: { message: "rls" } });
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { logPlay } = await load();
    await expect(logPlay(A)).resolves.toBeUndefined();
  });
});

describe("resolveArtwork", () => {
  it("asks the artwork function, which records nothing either", async () => {
    invoke.mockResolvedValue({
      data: {
        urls: [{ song_id: A, url: "https://signed/thumb.jpg" }],
        expires_in: 3600,
      },
      error: null,
    });

    const { resolveArtwork } = await load();
    const out = await resolveArtwork([A, B]);

    expect(invoke).toHaveBeenCalledWith("songs-artwork-batch", {
      body: { song_ids: [A, B] },
    });
    // B had no cover of its own, so it is simply absent. Map by id.
    expect(out.urls).toEqual([{ songId: A, url: "https://signed/thumb.jpg" }]);
  });

  it("sends at most the five hundred the function accepts", async () => {
    invoke.mockResolvedValue({
      data: { urls: [], expires_in: 3600 },
      error: null,
    });

    const many = Array.from(
      { length: 600 },
      (_, n) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`
    );

    const { resolveArtwork } = await load();
    await resolveArtwork(many);

    // Over it is a 400 rather than a truncated answer.
    expect(invoke.mock.calls[0][1].body.song_ids).toHaveLength(500);
  });
});
