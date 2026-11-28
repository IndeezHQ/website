import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The dashboard numbers.
 *
 * The distinction worth protecting is a real zero against a missing number.
 * Shares counts zero until the app starts calling record_share, and that is
 * a measurement, not an absence: a tile that hid it would be hiding the one
 * fact somebody needs to know.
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

const payload = {
  users: { total: 1284, last_7d: 41, last_30d: 160 },
  songs: { total: 377, last_7d: 12, last_30d: 55 },
  plays: { total: 9021, last_7d: 410, last_30d: 1600 },
  shares: { total: 0, last_7d: 0, last_30d: 0 },
  zine: { pending: 2, approved: 127, featured: 0, hidden: 1 },
};

const load = () => import("./app-stats");

describe("getAppStats", () => {
  it("reads the whole dashboard from one call", async () => {
    rpc.mockResolvedValue({ data: payload, error: null });
    const { getAppStats } = await load();

    await expect(getAppStats()).resolves.toEqual({
      users: { total: 1284, last7d: 41, last30d: 160 },
      songs: { total: 377, last7d: 12, last30d: 55 },
      plays: { total: 9021, last7d: 410, last30d: 1600 },
      shares: { total: 0, last7d: 0, last30d: 0 },
      zine: { pending: 2, approved: 127, featured: 0, hidden: 1 },
    });
    expect(rpc).toHaveBeenCalledWith("app_stats");
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("keeps a real zero rather than losing it", async () => {
    // Shares is zero until the app records one. That is the number.
    rpc.mockResolvedValue({ data: payload, error: null });
    const { getAppStats } = await load();
    const stats = await getAppStats();

    expect(stats?.shares.total).toBe(0);
  });

  it("stays quiet when the gate refuses, and loud when something breaks", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    rpc.mockResolvedValue({ error: { message: "not_staff" } });
    const { getAppStats } = await load();
    await expect(getAppStats()).resolves.toBeNull();
    expect(logged).not.toHaveBeenCalled();

    vi.resetModules();
    rpc.mockResolvedValue({ error: { message: "deadlock detected" } });
    const again = await load();
    await expect(again.getAppStats()).resolves.toBeNull();
    expect(logged).toHaveBeenCalled();
  });

  it("copes with a count arriving as text", async () => {
    // jsonb counts are numbers, but a drifting RPC could send strings.
    rpc.mockResolvedValue({
      data: { ...payload, users: { total: "1284", last_7d: "41" } },
      error: null,
    });
    const { getAppStats } = await load();
    await expect(getAppStats()).resolves.toMatchObject({
      users: { total: 1284, last7d: 41, last30d: 0 },
    });
  });

  it("never shows a negative or nonsense count", async () => {
    rpc.mockResolvedValue({
      data: { ...payload, songs: { total: -5, last_7d: null } },
      error: null,
    });
    const { getAppStats } = await load();
    await expect(getAppStats()).resolves.toMatchObject({
      songs: { total: 0, last7d: 0, last30d: 0 },
    });
  });

  it("survives a payload missing whole sections", async () => {
    rpc.mockResolvedValue({ data: { users: { total: 3 } }, error: null });
    const { getAppStats } = await load();
    await expect(getAppStats()).resolves.toMatchObject({
      users: { total: 3, last7d: 0, last30d: 0 },
      zine: { pending: 0, approved: 0, featured: 0, hidden: 0 },
    });
  });
});

describe("formatCount", () => {
  it("separates thousands, because four figures stop being scannable", async () => {
    const { formatCount } = await load();
    expect(formatCount(9021)).toBe("9,021");
    expect(formatCount(0)).toBe("0");
  });
});
