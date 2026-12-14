import { readFileSync } from "node:fs";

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
  // eslint-disable-next-line no-var
  var __pathname: string | undefined;
}

const show = (pathname: string) => {
  globalThis.__pathname = pathname;
  return render(<StaffNav />);
};

describe("the staff nav", () => {
  it("puts the newsroom first, because it is the one that does work", () => {
    show("/staff/newsroom");
    const tabs = screen.getAllByRole("link").map((a) => a.textContent);
    expect(tabs).toEqual(["Newsroom", "App stats", "Performance"]);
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

  it("marks App stats on its own page and nowhere else", () => {
    show("/staff/stats");
    expect(screen.getByRole("link", { name: "App stats" })).toHaveAttribute(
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
});
