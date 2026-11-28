import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Apple's public lookup. The distinction that matters is "not on sale yet",
 * which is an answer, against "could not ask", which is not: the first is
 * worth showing on the tile and the second is worth hiding.
 */

afterEach(() => {
  vi.resetModules();
  vi.restoreAllMocks();
});

const load = () => import("./store-status");

function reply(body: unknown, ok = true) {
  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok,
    json: async () => body,
  } as Response);
}

describe("getAppleStatus", () => {
  it("reports the live version once the app is on sale", async () => {
    reply({
      resultCount: 1,
      results: [{ version: "1.2.0", currentVersionReleaseDate: "2026-12-01" }],
    });
    const { getAppleStatus } = await load();

    await expect(getAppleStatus()).resolves.toEqual({
      released: true,
      version: "1.2.0",
      releasedAt: "2026-12-01",
    });
  });

  it("treats no results as not released, not as a failure", async () => {
    reply({ resultCount: 0, results: [] });
    const { getAppleStatus } = await load();

    await expect(getAppleStatus()).resolves.toEqual({
      released: false,
      version: null,
      releasedAt: null,
    });
  });

  it("says nothing at all when Apple cannot be reached", async () => {
    // Different from "not released": the tile must not claim to know.
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    const { getAppleStatus } = await load();
    await expect(getAppleStatus()).resolves.toBeNull();
  });

  it("says nothing on a bad response", async () => {
    reply({}, false);
    const { getAppleStatus } = await load();
    await expect(getAppleStatus()).resolves.toBeNull();
  });

  it("asks Apple for the right app", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ resultCount: 0, results: [] }),
    } as Response);
    const { getAppleStatus } = await load();
    await getAppleStatus();

    // The id is taken from the store URL, so the two cannot drift apart.
    expect(String(spy.mock.calls[0][0])).toContain("id=6802010123");
  });
});
