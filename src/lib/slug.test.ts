import { describe, expect, it } from "vitest";

import { normaliseSlug, toSlug } from "./slug";

/**
 * A published slug is stored as the article's `link` and handed to the app.
 * It can never change afterwards, so the rules that produce it are worth
 * pinning rather than leaving to whatever the function happens to do today.
 */

const ID = "a1b2c3d4-0000-0000-0000-000000000000";

describe("toSlug", () => {
  it("reads as the headline, with a short id to keep it unique", () => {
    expect(toSlug("The venues that survived", ID)).toBe(
      "the-venues-that-survived-a1b2c3"
    );
  });

  it("gives two articles with the same headline different slugs", () => {
    const a = toSlug("Same headline", "aaaaaa11-0000-0000-0000-000000000000");
    const b = toSlug("Same headline", "bbbbbb22-0000-0000-0000-000000000000");
    expect(a).not.toBe(b);
  });

  it("caps a long headline rather than producing an unusable url", () => {
    const slug = toSlug(
      "A very long headline that simply keeps going and going well past any reasonable length",
      ID
    );
    expect(slug.split("-").length).toBe(9); // 8 words plus the id
  });

  it("keeps accented words readable rather than dropping the letter", () => {
    expect(toSlug("Beyoncé live", ID)).toBe("beyonce-live-a1b2c3");
  });

  it("strips punctuation instead of escaping it into the url", () => {
    expect(toSlug("Who? What! (Really)", ID)).toBe("who-what-really-a1b2c3");
  });

  it("still returns something usable when the title has no latin letters", () => {
    // A worse URL than a readable one, but a working one.
    expect(toSlug("!!!", ID)).toBe("a1b2c3");
    expect(toSlug("東京の夜", ID)).toBe("a1b2c3");
  });

  it("never emits a leading, trailing or doubled hyphen", () => {
    for (const title of ["  spaced  out  ", "--dashes--", "a  b", "!!!"]) {
      const slug = toSlug(title, ID);
      expect(slug).not.toMatch(/^-|-$|--/);
    }
  });

  it("is url safe whatever it is given", () => {
    for (const title of ["a/b", "x?y=z", "100% proof", "a b&c"]) {
      expect(toSlug(title, ID)).toMatch(/^[a-z0-9-]+$/);
    }
  });
});

describe("normaliseSlug", () => {
  it("resolves a link however it was typed or pasted", () => {
    expect(normaliseSlug("  The-Venues-A1B2C3 ")).toBe("the-venues-a1b2c3");
  });
});
