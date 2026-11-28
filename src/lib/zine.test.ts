import { describe, expect, it } from "vitest";

/**
 * The shared vocabulary. Renaming anything here is a three repo change, so
 * these exist to make that break loudly rather than quietly.
 */

describe("the shared vocabulary", () => {
  it("only lets approved and featured articles reach the app", async () => {
    const { PUBLIC_STATUSES } = await import("./zine");
    expect(PUBLIC_STATUSES).toEqual(["approved", "featured"]);
    expect(PUBLIC_STATUSES).not.toContain("pending");
    expect(PUBLIC_STATUSES).not.toContain("hidden");
  });

  it("keeps the rpc names in one place, since the backend owns them", async () => {
    const { RPC } = await import("./zine");
    // set_article_status is fixed by the spec. The other is the website's
    // proposal and is recorded in ZINE_CONTRACT.md for the backend to confirm.
    expect(RPC.setStatus).toBe("set_article_status");
    expect(RPC.feedQueue).toBe("get_zine_feed_queue");
    expect(RPC.upsertOriginal).toBe("upsert_original_article");
  });
});
