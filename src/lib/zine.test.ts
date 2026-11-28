import { describe, expect, it } from "vitest";

import { PAGE_SIZE, PUBLIC_STATUSES, RPC, explainRpcError } from "./zine";

/**
 * The shared vocabulary. Renaming anything here is a three repo change, so
 * these exist to make that break loudly rather than quietly.
 */

describe("the shared vocabulary", () => {
  it("only lets approved and featured articles reach the app", () => {
    expect(PUBLIC_STATUSES).toEqual(["approved", "featured"]);
    expect(PUBLIC_STATUSES).not.toContain("pending");
    expect(PUBLIC_STATUSES).not.toContain("hidden");
  });

  it("uses the backend's rpc names, which the backend owns", () => {
    expect(RPC).toMatchObject({
      isStaff: "is_staff",
      listQueue: "zine_list_queue",
      setStatus: "zine_set_status",
      upsertOriginal: "zine_upsert_original",
      listSources: "zine_list_sources",
      sourceUpsert: "zine_source_upsert",
      sourceSetEnabled: "zine_source_set_enabled",
      appStats: "app_stats",
    });
  });

  it("stays inside the page size the backend will accept", () => {
    expect(PAGE_SIZE).toBeLessThanOrEqual(200);
  });
});

describe("explainRpcError", () => {
  it("turns a raised error into something a person can act on", () => {
    expect(explainRpcError({ message: 'raise "not_staff"' })).toMatch(
      /not staff/i
    );
    expect(explainRpcError({ message: "title_required" })).toMatch(/title/i);
  });

  it("says plainly when the backend has not shipped something", () => {
    expect(explainRpcError({ code: "PGRST202" })).toMatch(/not shipped/i);
  });

  it("does not pretend to understand an error it has never seen", () => {
    expect(
      explainRpcError({ code: "42501", message: "permission denied" })
    ).toBe("Something went wrong. Try again.");
  });
});
