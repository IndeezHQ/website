import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The public article page, which is the only place in this repo that reads a
 * table directly rather than going through an RPC.
 *
 * That makes it the one path where an unpublished original could reach the
 * open web. RLS is supposed to prevent it, and the query asks for approved
 * and featured anyway: two locks, because a policy is one migration away
 * from being loosened by someone who does not know this page exists.
 *
 * These tests are about the question being asked, not the answer coming
 * back. A test that only checks the happy path would pass just as well if
 * the status filter were deleted.
 */

const maybeSingle = vi.fn();
const inFn = vi.fn(() => ({ maybeSingle }));
const eq2 = vi.fn(() => ({ in: inFn }));
const eq1 = vi.fn(() => ({ eq: eq2 }));
const select = vi.fn(() => ({ eq: eq1 }));
const from = vi.fn(() => ({ select }));

vi.mock("./supabase/server", () => ({
  createClient: async () => ({ from }),
  isConfigured: () => true,
}));

const row = {
  id: "a-1",
  slug: "the-venues-a1b2c3",
  title: "The venues that survived",
  description: "Grassroots rooms are closing at two a week.",
  image_url: null,
  publisher: "David Pears",
  published_at: "2026-11-28T09:00:00Z",
  body: "## What it cost",
};

afterEach(() => {
  vi.resetModules();
  for (const m of [maybeSingle, inFn, eq2, eq1, select, from]) m.mockClear();
  maybeSingle.mockReset();
  vi.restoreAllMocks();
});

const load = () => import("./zine-article");

describe("getPublishedArticle", () => {
  it("returns a published original", async () => {
    maybeSingle.mockResolvedValue({ data: row, error: null });
    const { getPublishedArticle } = await load();

    await expect(getPublishedArticle(row.slug)).resolves.toEqual(row);
  });

  it("asks only for statuses the public may see", async () => {
    // The guard that matters. If RLS were ever loosened, this is what still
    // keeps a draft off the web.
    maybeSingle.mockResolvedValue({ data: row, error: null });
    const { getPublishedArticle } = await load();
    await getPublishedArticle(row.slug);

    expect(inFn).toHaveBeenCalledWith("status", ["approved", "featured"]);
  });

  it("asks only for originals, never a fed article", async () => {
    maybeSingle.mockResolvedValue({ data: row, error: null });
    const { getPublishedArticle } = await load();
    await getPublishedArticle(row.slug);

    expect(eq2).toHaveBeenCalledWith("source_type", "original");
  });

  it("lowercases the slug, so a link resolves however it was typed", async () => {
    maybeSingle.mockResolvedValue({ data: row, error: null });
    const { getPublishedArticle } = await load();
    await getPublishedArticle("  The-Venues-A1B2C3 ");

    expect(eq1).toHaveBeenCalledWith("slug", "the-venues-a1b2c3");
  });

  it("returns nothing for a slug that is not there", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    const { getPublishedArticle } = await load();
    await expect(getPublishedArticle("nope")).resolves.toBeNull();
  });

  it("returns nothing rather than half an article", async () => {
    // A row with no title or no slug is drift, not content.
    for (const broken of [
      { ...row, title: "" },
      { ...row, slug: null },
    ]) {
      vi.resetModules();
      maybeSingle.mockResolvedValue({ data: broken, error: null });
      const { getPublishedArticle } = await load();
      await expect(getPublishedArticle(row.slug)).resolves.toBeNull();
    }
  });

  it("stays quiet while the table does not exist yet", async () => {
    // Expected during the backend rollout. Logging it would bury the real
    // errors underneath.
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    maybeSingle.mockResolvedValue({
      error: { code: "42P01", message: "no such table" },
    });
    const { getPublishedArticle } = await load();

    await expect(getPublishedArticle(row.slug)).resolves.toBeNull();
    expect(logged).not.toHaveBeenCalled();
  });

  it("says something when the failure is not expected", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    maybeSingle.mockResolvedValue({
      error: { code: "42501", message: "permission denied" },
    });
    const { getPublishedArticle } = await load();

    await expect(getPublishedArticle(row.slug)).resolves.toBeNull();
    expect(logged).toHaveBeenCalled();
  });

  it("gives the page an empty body rather than undefined", async () => {
    maybeSingle.mockResolvedValue({
      data: { ...row, body: null },
      error: null,
    });
    const { getPublishedArticle } = await load();
    await expect(getPublishedArticle(row.slug)).resolves.toMatchObject({
      body: "",
    });
  });
});
