import { render, screen } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RemoteImage } from "./remote-image";

/**
 * Publisher images. The referrer assertion is the one that matters: several
 * feeds serve a "this image was hotlinked" graphic when the Referer is their
 * own site's visitor rather than the site itself, and it arrives as a valid
 * 200, so nothing downstream can tell it apart from a real photograph.
 */

describe("RemoteImage", () => {
  it("never sends a referrer, which is what gets the real image back", () => {
    render(<RemoteImage src="https://publisher.example/a.jpg" alt="" />);
    expect(screen.getByRole("presentation")).toHaveAttribute(
      "referrerpolicy",
      "no-referrer"
    );
  });

  it("shows the artwork when there is some", () => {
    render(<RemoteImage src="https://publisher.example/a.jpg" alt="Cover" />);
    expect(screen.getByAltText("Cover")).toHaveAttribute(
      "src",
      "https://publisher.example/a.jpg"
    );
  });

  it("falls back to the Indeez mark when there is no image at all", () => {
    const { container } = render(<RemoteImage src={null} alt="Cover" />);
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "/brand/favicon.png"
    );
  });

  it("falls back when the image is there but will not load", () => {
    // A dead link on a publisher's site is normal and should not leave a
    // hole in the row.
    const { container } = render(
      <RemoteImage src="https://publisher.example/gone.jpg" alt="Cover" />
    );
    fireEvent.error(screen.getByAltText("Cover"));
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "/brand/favicon.png"
    );
  });

  it("keeps the caller's sizing on the fallback too", () => {
    // Otherwise a missing image collapses the row it is in.
    const { container } = render(
      <RemoteImage src={null} alt="" className="h-20 w-20 rounded-lg" />
    );
    expect(container.firstChild).toHaveClass("h-20", "w-20", "rounded-lg");
  });
});
