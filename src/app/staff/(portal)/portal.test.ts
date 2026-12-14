import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * The portal holds two jobs, and they stay apart.
 *
 * The Newsroom is editorial and Stats is the numbers. They are reached
 * from two tiles on the dashboard, and the whole point of splitting
 * them was that neither should be in the other's way. A row of tabs
 * across the top of both says they are one thing with a switch, which
 * is the arrangement they were just pulled out of.
 *
 * Easy to undo by adding "a quick link", which is how it got built the
 * first time.
 */

const read = (path: string) => readFileSync(path, "utf8");
const layout = () => read("src/app/staff/(portal)/layout.tsx");

describe("the staff portal", () => {
  it("has no section nav across the top", () => {
    expect(existsSync("src/app/staff/(portal)/staff-nav.tsx")).toBe(false);
    expect(layout()).not.toContain("StaffNav");
  });

  it("gives you a way back to the dashboard instead", () => {
    // Otherwise removing the tabs leaves a staff page with no way out
    // but the browser's back button.
    expect(layout()).toContain('href="/dashboard"');
  });

  it("keeps the two sections from linking to each other", () => {
    const newsroom = read("src/app/staff/(portal)/newsroom/page.tsx");
    const stats = read("src/app/staff/(portal)/stats/page.tsx");

    expect(newsroom).not.toContain("/staff/stats");
    expect(stats).not.toContain("/staff/newsroom");
  });

  it("still opens the door on the newsroom", () => {
    // /staff is where sign-in sends people, so it has to land
    // somewhere. The newsroom is the daily job.
    expect(read("src/app/staff/(portal)/page.tsx")).toContain(
      'redirect("/staff/newsroom")'
    );
  });

  it("keeps release health with the rest of the numbers", () => {
    // Performance was a section of its own with three tiles in it, two
    // of them waiting on a token. It is a block on the Stats page now.
    expect(read("src/app/staff/(portal)/stats/page.tsx")).toContain(
      "<Performance />"
    );
    expect(existsSync("src/app/staff/(portal)/performance")).toBe(false);
  });
});
