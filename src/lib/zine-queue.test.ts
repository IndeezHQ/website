import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The newsroom reader, and the one rule in it that is not a preference.
 *
 * Feed articles are other people's journalism. We show a headline, a short
 * excerpt, a thumbnail and a link, never the body, even when the row carries
 * one. That is enforced by the type having no `body` field and by the test
 * below, because a type is erased at runtime and a database row is not.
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
  source_id: "s-1",
  source_name: "The Quietus",
  guid: "https://publisher.example/story",
  title: "Some band signs to some label",
  description: "A short excerpt.",
  image_url: "https://example.com/a.jpg",
  link: "https://publisher.example/story",
  publisher: "The Quietus",
  slug: null,
  status: "approved",
  published_at: "2026-11-01T10:00:00Z",
  created_at: "2026-11-01T11:00:00Z",
};

const load = () => import("./zine-queue");

describe("getQueue", () => {
  it("returns the page in the shared shape", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    const { getQueue } = await load();

    await expect(getQueue({ statuses: ["approved"] })).resolves.toEqual({
      ok: true,
      articles: [row],
      nextCursor: null,
    });
  });

  it("asks the backend by its real name and signature", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getQueue } = await load();
    await getQueue({ statuses: ["pending"], sourceType: "feed", cursor: "c" });

    expect(rpc).toHaveBeenCalledWith("zine_list_queue", {
      p_status: null,
      p_statuses: ["pending"],
      p_source_type: "feed",
      p_limit: 50,
      p_cursor: "c",
    });
  });

  it("asks for several statuses at once, which is what Live is", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getQueue } = await load();
    await getQueue({ statuses: ["approved", "featured"] });

    expect(rpc.mock.calls[0][1]).toMatchObject({
      p_statuses: ["approved", "featured"],
    });
  });

  it("always sends p_status explicitly, so the default cannot bite", async () => {
    // The RPC defaults p_status to 'pending', which is nearly always empty
    // now that sources auto approve. Omitting it would show a blank page.
    rpc.mockResolvedValue({ data: [], error: null });
    const { getQueue } = await load();
    await getQueue({ statuses: null });

    expect(rpc.mock.calls[0][1]).toMatchObject({
      p_status: null,
      p_statuses: null,
    });
  });

  it("never carries a publisher's body through, whatever the row holds", async () => {
    // The database now refuses to store one on a feed row, and this type
    // cannot express one. Both, because either alone is one change away.
    rpc.mockResolvedValue({
      data: [{ ...row, body: "The entire article, word for word." }],
      error: null,
    });
    const { getQueue } = await load();
    const page = await getQueue({ statuses: ["approved"] });

    expect(page.ok).toBe(true);
    if (!page.ok) return;
    expect(page.articles[0]).not.toHaveProperty("body");
    expect(JSON.stringify(page.articles)).not.toContain("word for word");
  });

  it("pages on created_at, and stops when the page is short", async () => {
    const full = Array.from({ length: 50 }, (_, i) => ({
      ...row,
      id: `a-${i}`,
      created_at: `2026-11-01T10:00:${String(i).padStart(2, "0")}Z`,
    }));
    rpc.mockResolvedValue({ data: full, error: null });
    const { getQueue } = await load();

    const page = await getQueue({ statuses: ["approved"] });
    expect(page.ok && page.nextCursor).toBe("2026-11-01T10:00:49Z");

    vi.resetModules();
    rpc.mockResolvedValue({ data: full.slice(0, 10), error: null });
    const { getQueue: again } = await load();
    expect((await again({ statuses: ["approved"] })).ok && true).toBe(true);
    await expect(again({ statuses: ["approved"] })).resolves.toMatchObject({
      nextCursor: null,
    });
  });

  it("tells a missing backend apart from a broken one", async () => {
    rpc.mockResolvedValue({ error: { code: "PGRST202", message: "no fn" } });
    const { getQueue } = await load();
    await expect(getQueue({ statuses: ["approved"] })).resolves.toEqual({
      ok: false,
      reason: "not_ready",
    });

    vi.resetModules();
    rpc.mockResolvedValue({ error: { code: "42501", message: "denied" } });
    const { getQueue: again } = await load();
    await expect(again({ statuses: ["approved"] })).resolves.toEqual({
      ok: false,
      reason: "failed",
    });
  });

  it("falls back to pending rather than trusting an unknown status", async () => {
    rpc.mockResolvedValue({
      data: [{ ...row, status: "whatever" }],
      error: null,
    });
    const { getQueue } = await load();
    const page = await getQueue({ statuses: ["approved"] });
    expect(page.ok && page.articles[0].status).toBe("pending");
  });

  it("turns blank strings into nulls so the UI has one empty case", async () => {
    rpc.mockResolvedValue({
      data: [{ ...row, description: "   ", image_url: "" }],
      error: null,
    });
    const { getQueue } = await load();
    const page = await getQueue({ statuses: ["approved"] });

    expect(page.ok && page.articles[0].description).toBeNull();
    expect(page.ok && page.articles[0].image_url).toBeNull();
  });

  it("survives the rpc returning nothing at all", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const { getQueue } = await load();
    await expect(getQueue({ statuses: ["approved"] })).resolves.toEqual({
      ok: true,
      articles: [],
      nextCursor: null,
    });
  });
});

describe("getZineCounts", () => {
  it("reads exact counts from app_stats rather than counting a page", async () => {
    // Counting the rendered page would report 50 forever, and look real.
    rpc.mockResolvedValue({
      data: { zine: { pending: 0, approved: 412, featured: 6, hidden: 19 } },
      error: null,
    });
    const { getZineCounts } = await load();

    await expect(getZineCounts()).resolves.toEqual({
      pending: 0,
      approved: 412,
      featured: 6,
      hidden: 19,
    });
    expect(rpc).toHaveBeenCalledWith("app_stats");
  });

  it("returns nothing rather than zeroes when the stats are unavailable", async () => {
    // Tab labels simply lose their numbers. Showing zero would be a lie.
    rpc.mockResolvedValue({ error: { code: "PGRST202", message: "no fn" } });
    const { getZineCounts } = await load();
    await expect(getZineCounts()).resolves.toBeNull();
  });
});

describe("getOriginalForEdit", () => {
  const original = {
    ...row,
    id: "o-1",
    source_type: "original",
    slug: "a-piece-abc123",
    publisher: "David Pears",
    body: "## The piece itself",
    status: "approved",
  };

  it("returns the one shape that carries a body", async () => {
    rpc.mockResolvedValue({ data: [original], error: null });
    const { getOriginalForEdit } = await load();

    await expect(getOriginalForEdit("o-1")).resolves.toEqual({
      id: "o-1",
      title: original.title,
      slug: "a-piece-abc123",
      description: original.description,
      image_url: original.image_url,
      publisher: "David Pears",
      status: "approved",
      body: "## The piece itself",
    });
  });

  it("asks only for originals", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getOriginalForEdit } = await load();
    await getOriginalForEdit("o-1");

    expect(rpc.mock.calls[0][1]).toMatchObject({
      p_source_type: "original",
      p_statuses: null,
    });
  });

  it("returns nothing for an id that is not there", async () => {
    rpc.mockResolvedValue({ data: [original], error: null });
    const { getOriginalForEdit } = await load();
    await expect(getOriginalForEdit("nope")).resolves.toBeNull();
  });

  it("gives the editor an empty body rather than undefined", async () => {
    rpc.mockResolvedValue({ data: [{ ...original, body: null }], error: null });
    const { getOriginalForEdit } = await load();
    await expect(getOriginalForEdit("o-1")).resolves.toMatchObject({
      body: "",
    });
  });
});
