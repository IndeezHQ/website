import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The feed queue, and the one rule in it that is not a preference.
 *
 * Feed articles are other people's journalism. We show a headline, a short
 * excerpt, a thumbnail and a link, and never the body, even when the feed
 * hands us the whole piece. That is enforced here by the type having no
 * `body` field, and by this test, because a type is erased at runtime and a
 * row from the database is not.
 */

const rpc = vi.fn();
vi.mock("./supabase/server", () => ({
  createClient: async () => ({ rpc }),
  isConfigured: () => true,
}));

afterEach(() => {
  vi.resetModules();
  rpc.mockReset();
});

const row = {
  id: "a-1",
  title: "Some band signs to some label",
  description: "A short excerpt.",
  image_url: "https://example.com/a.jpg",
  link: "https://publisher.example/story",
  publisher: "The Quietus",
  author: "A Writer",
  published_at: "2026-11-01T10:00:00Z",
  status: "pending",
};

describe("getFeedQueue", () => {
  it("returns the queue in the shared shape", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getFeedQueue } = await import("./zine-queue");

    const result = await getFeedQueue();
    expect(result).toEqual({
      ok: true,
      articles: [{ ...row, source_type: "feed" }],
    });
  });

  it("never carries a publisher's body through, whatever the row holds", async () => {
    // A feed that includes full text is normal. Passing it on is not.
    rpc.mockResolvedValue({
      data: [{ ...row, body: "The entire article, word for word." }],
      error: null,
    });
    const { getFeedQueue } = await import("./zine-queue");

    const result = await getFeedQueue();
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.articles[0]).not.toHaveProperty("body");
    expect(JSON.stringify(result.articles)).not.toContain("word for word");
  });

  it("tells a missing backend apart from a broken one", async () => {
    // Both would otherwise show an empty queue, and only one is expected.
    rpc.mockResolvedValue({ error: { code: "PGRST202", message: "no fn" } });
    const { getFeedQueue } = await import("./zine-queue");
    await expect(getFeedQueue()).resolves.toEqual({
      ok: false,
      reason: "not_ready",
    });

    vi.resetModules();
    rpc.mockResolvedValue({ error: { code: "42501", message: "denied" } });
    const again = await import("./zine-queue");
    await expect(again.getFeedQueue()).resolves.toEqual({
      ok: false,
      reason: "failed",
    });
  });

  it("falls back to pending rather than trusting an unknown status", async () => {
    rpc.mockResolvedValue({
      data: [{ ...row, status: "whatever" }],
      error: null,
    });
    const { getFeedQueue } = await import("./zine-queue");
    const result = await getFeedQueue();

    expect(result.ok && result.articles[0].status).toBe("pending");
  });

  it("turns blank strings into nulls so the UI has one empty case", async () => {
    rpc.mockResolvedValue({
      data: [{ ...row, description: "   ", image_url: "" }],
      error: null,
    });
    const { getFeedQueue } = await import("./zine-queue");
    const result = await getFeedQueue();

    expect(result.ok && result.articles[0].description).toBeNull();
    expect(result.ok && result.articles[0].image_url).toBeNull();
  });

  it("survives the rpc returning nothing at all", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const { getFeedQueue } = await import("./zine-queue");
    await expect(getFeedQueue()).resolves.toEqual({ ok: true, articles: [] });
  });
});
