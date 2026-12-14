import { existsSync, readFileSync } from "node:fs";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StaffNav } from "./staff-nav";

/**
 * The portal's three sections, and which one the door opens on.
 *
 * The order is a claim about how the place is used: the newsroom is a
 * daily job and the numbers are a weekly glance. It is easy to reorder
 * these by accident and nothing else would notice.
 */

/* usePathname needs the app router, which jsdom has none of. */
vi.mock("next/navigation", () => ({
  usePathname: () => globalThis.__pathname ?? "/staff/newsroom",
}));

declare global {
  var __pathname: string | undefined;
}

const show = (pathname: string) => {
  globalThis.__pathname = pathname;
  return render(<StaffNav />);
};

describe("the staff nav", () => {
  it("holds two sections, because they are two jobs", () => {
    // Editorial and numbers. It was three tabs with the numbers split
    // across two of them, which read as one thing with a reporting tab
    // bolted on. Newsroom first: curating is daily, numbers are a
    // weekly glance.
    show("/staff/newsroom");
    const tabs = screen.getAllByRole("link").map((a) => a.textContent);
    expect(tabs).toEqual(["Newsroom", "Stats"]);
  });

  it("marks only the section you are in", () => {
    // Every section has its own path now. The index used to be /staff
    // and needed an exact match, or App stats looked active on every
    // page in the portal.
    show("/staff/newsroom/sources");

    const current = screen
      .getAllByRole("link")
      .filter((a) => a.getAttribute("aria-current") === "page")
      .map((a) => a.textContent);

    expect(current).toEqual(["Newsroom"]);
  });

  it("marks Stats on its own page and nowhere else", () => {
    show("/staff/stats");
    expect(screen.getByRole("link", { name: "Stats" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "Newsroom" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("opens the door on the newsroom", () => {
    // /staff redirects, so the first tab is also where you land.
    const index = readFileSync("src/app/staff/(portal)/page.tsx", "utf8");
    expect(index).toContain('redirect("/staff/newsroom")');
  });

  it("keeps release health with the rest of the numbers", () => {
    // Performance was a section of its own with three tiles in it, two
    // of them waiting on a token. It is a block on the Stats page now.
    const stats = readFileSync("src/app/staff/(portal)/stats/page.tsx", "utf8");
    expect(stats).toContain("<Performance />");
    expect(existsSync("src/app/staff/(portal)/performance")).toBe(false);
  });
});
