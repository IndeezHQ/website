import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The public Zine feed.
 *
 * Two things are worth pinning. The column names are a contract with a
 * shipped mobile build, so they cannot be renamed on the way through. And
 * there is no `body`: a feed article is a headline, an excerpt, a thumbnail
 * and a link, and reading it happens on the publisher's page.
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
  id: "a-1",
  source_type: "feed",
  title: "TIDAL to ban AI-generated music",
  description: "A short excerpt.",
  image_url: "https://publisher.example/a.jpg",
  link: "https://publisher.example/story",
  publisher: "The Quietus",
  published_at: "2026-12-01T09:00:00Z",
  status: "approved",
};

const load = () => import("./zine-feed");

describe("getZineFeed", () => {
  it("reads the same feed the app reads", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getZineFeed } = await load();

    const feed = await getZineFeed();
    expect(rpc).toHaveBeenCalledWith("get_zine_feed", {
      p_limit: 24,
      p_cursor: null,
    });
    expect(feed.items[0]).toEqual({
      id: "a-1",
      source_type: "feed",
      title: row.title,
      description: "A short excerpt.",
      image_url: row.image_url,
      link: row.link,
      publisher: "The Quietus",
      published_at: row.published_at,
      featured: false,
    });
  });

  it("never carries a body through, whatever the row holds", async () => {
    rpc.mockResolvedValue({
      data: [{ ...row, body: "The entire article, word for word." }],
      error: null,
    });
    const { getZineFeed } = await load();
    const feed = await getZineFeed();

    expect(feed.items[0]).not.toHaveProperty("body");
    expect(JSON.stringify(feed.items)).not.toContain("word for word");
  });

  it("marks featured items so the card can say so", async () => {
    rpc.mockResolvedValue({
      data: [{ ...row, status: "featured" }],
      error: null,
    });
    const { getZineFeed } = await load();
    expect((await getZineFeed()).items[0].featured).toBe(true);
  });

  it("pages on the last item's date, and stops on a short page", async () => {
    const full = Array.from({ length: 24 }, (_, i) => ({
      ...row,
      id: `a-${i}`,
      published_at: `2026-12-01T09:00:${String(i).padStart(2, "0")}Z`,
    }));
    rpc.mockResolvedValue({ data: full, error: null });
    const { getZineFeed } = await load();
    expect((await getZineFeed()).nextCursor).toBe("2026-12-01T09:00:23Z");

    vi.resetModules();
    rpc.mockResolvedValue({ data: full.slice(0, 5), error: null });
    const again = await load();
    expect((await again.getZineFeed()).nextCursor).toBeNull();
  });

  it("passes the cursor back when asked for older stories", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getZineFeed } = await load();
    await getZineFeed("2026-11-30T00:00:00Z");

    expect(rpc.mock.calls[0][1]).toMatchObject({
      p_cursor: "2026-11-30T00:00:00Z",
    });
  });

  it("drops a row with no headline rather than drawing an empty card", async () => {
    rpc.mockResolvedValue({
      data: [row, { ...row, id: "a-2", title: "" }],
      error: null,
    });
    const { getZineFeed } = await load();
    expect((await getZineFeed()).items).toHaveLength(1);
  });

  it("shows an empty feed rather than throwing when the call fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ error: { message: "boom" } });
    const { getZineFeed } = await load();

    await expect(getZineFeed()).resolves.toEqual({
      items: [],
      nextCursor: null,
    });
  });
});
