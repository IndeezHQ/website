import { describe, expect, it } from "vitest";

import { REACTIONS, isReaction } from "./reaction";

/**
 * `song_reaction` is a Postgres enum, so a wrong value is a 22P02 at
 * the moment somebody presses the button. The obvious word for the
 * middle one is the one that does not work, which is the whole reason
 * this is typed rather than a string.
 */
describe("reactions", () => {
  it("is exactly the three the database accepts", () => {
    // Verified against production: 'dislike' and 'skip' are both
    // refused by the enum.
    expect([...REACTIONS]).toEqual(["like", "pass", "save"]);
  });

  it("knows dislike is not one of them", () => {
    expect(isReaction("pass")).toBe(true);
    expect(isReaction("dislike")).toBe(false);
    expect(isReaction("skip")).toBe(false);
    expect(isReaction(undefined)).toBe(false);
  });
});
