import { describe, expect, it } from "vitest";

/**
 * Where sign in sends you afterwards.
 *
 * `?next=` exists so the staff gate and the account gate can bounce you
 * here and get you back. A `next` allowed to be an absolute URL would turn
 * our own sign in page into somebody else's redirector, which is a
 * genuinely useful thing to hand a phisher: the link is on our domain.
 *
 * The rule is reimplemented here rather than imported, because the page is
 * an async server component and the rule is three lines. If they ever
 * disagree, this test is what should be believed.
 */
function safeNext(raw: string | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

describe("safeNext", () => {
  it("follows a path on this site", () => {
    expect(safeNext("/staff")).toBe("/staff");
    expect(safeNext("/dashboard/p-1")).toBe("/dashboard/p-1");
  });

  it("falls back when nothing was asked for", () => {
    expect(safeNext(undefined)).toBe("/dashboard");
    expect(safeNext("")).toBe("/dashboard");
  });

  it("refuses anything that leaves this site", () => {
    for (const hostile of [
      "https://evil.example/phish",
      "http://evil.example",
      "//evil.example/phish",
      "javascript:alert(1)",
      "mailto:someone@example.com",
    ]) {
      expect(safeNext(hostile)).toBe("/dashboard");
    }
  });
});
