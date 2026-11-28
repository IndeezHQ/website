import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ComingSoon } from "./coming-soon";

describe("ComingSoon", () => {
  it("says what it is and offers a way back", () => {
    render(<ComingSoon title="Signing in is on its way" body="Use the app." />);

    expect(
      screen.getByRole("heading", { name: "Signing in is on its way" })
    ).toBeInTheDocument();
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to the site/i })
    ).toHaveAttribute("href", "/");
  });

  it("gives people somewhere to write to instead", () => {
    render(<ComingSoon title="Title" body="Body." />);
    expect(
      screen.getByRole("link", { name: /talk to us/i }).getAttribute("href")
    ).toMatch(/^mailto:/);
  });
});

describe("the staff way in", () => {
  it("is absent unless the page asks for it", () => {
    render(<ComingSoon title="T" body="B" />);
    expect(
      screen.queryByRole("link", { name: /staff access/i })
    ).not.toBeInTheDocument();
  });

  it("points at the staff sign in when it is asked for", () => {
    // The team has to be able to find the portal without it being an
    // invitation. The link reveals nothing: the gate is server side, and a
    // non-staff account that follows it gets a 404.
    render(<ComingSoon title="T" body="B" staffLink />);
    expect(screen.getByRole("link", { name: /staff access/i })).toHaveAttribute(
      "href",
      "/staff/sign-in"
    );
  });
});
