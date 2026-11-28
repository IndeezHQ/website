import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The sources list.
 *
 * The ordering test is the one that earns its place. The list is read when
 * something has gone wrong far more often than when nothing has, so a source
 * that is failing has to be at the top rather than wherever the alphabet put
 * it.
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

const base = {
  id: "s-1",
  name: "The Quietus",
  country: "UK",
  feed_url: "https://thequietus.com/feed",
  kind: "rss",
  enabled: true,
  auto_approve: true,
  last_fetched_at: "2026-11-28T09:00:00Z",
  last_status: "ok",
  last_error: null,
};

const load = () => import("./zine-sources");

describe("getSources", () => {
  it("returns the sources in the shared shape", async () => {
    rpc.mockResolvedValue({ data: [base], error: null });
    const { getSources } = await load();

    await expect(getSources()).resolves.toEqual({ ok: true, sources: [base] });
    expect(rpc).toHaveBeenCalledWith("zine_list_sources");
  });

  it("puts whatever is broken at the top, then sorts by name", async () => {
    rpc.mockResolvedValue({
      data: [
        { ...base, id: "a", name: "Aardvark Zine", last_status: "ok" },
        { ...base, id: "b", name: "Zebra Weekly", last_status: "error" },
        { ...base, id: "c", name: "Mongoose Monthly", last_status: "blocked" },
        { ...base, id: "d", name: "Badger Quarterly", last_status: "ok" },
      ],
      error: null,
    });
    const { getSources } = await load();
    const list = await getSources();

    expect(list.ok && list.sources.map((s) => s.name)).toEqual([
      "Zebra Weekly", // failing
      "Mongoose Monthly", // blocked
      "Aardvark Zine", // then alphabetical
      "Badger Quarterly",
    ]);
  });

  it("treats a missing flag as the safer answer, not as true", async () => {
    // A source is not fetching, and is not publishing straight through,
    // unless the backend actually says so.
    rpc.mockResolvedValue({
      data: [{ ...base, enabled: undefined, auto_approve: undefined }],
      error: null,
    });
    const { getSources } = await load();
    const list = await getSources();

    expect(list.ok && list.sources[0].enabled).toBe(false);
    expect(list.ok && list.sources[0].auto_approve).toBe(false);
  });

  it("tells a missing backend apart from a broken one", async () => {
    rpc.mockResolvedValue({ error: { code: "PGRST202", message: "no fn" } });
    const { getSources } = await load();
    await expect(getSources()).resolves.toEqual({
      ok: false,
      reason: "not_ready",
    });

    vi.resetModules();
    rpc.mockResolvedValue({ error: { code: "42501", message: "denied" } });
    const { getSources: again } = await load();
    await expect(again()).resolves.toEqual({ ok: false, reason: "failed" });
  });

  it("survives a row with almost nothing on it", async () => {
    rpc.mockResolvedValue({ data: [{ id: "s-9" }], error: null });
    const { getSources } = await load();
    const list = await getSources();

    expect(list.ok && list.sources[0]).toMatchObject({
      id: "s-9",
      name: "Untitled source",
      enabled: false,
      auto_approve: false,
    });
  });
});

describe("isManualOnly", () => {
  it("covers both the configured case and the discovered one", async () => {
    const { isManualOnly } = await import("./zine");

    // Declared as manual.
    expect(isManualOnly({ ...base, kind: "manual" })).toBe(true);
    // Or found out the hard way, which is what Under the Radar does.
    expect(isManualOnly({ ...base, last_status: "blocked" })).toBe(true);
    expect(isManualOnly(base)).toBe(false);
  });
});
