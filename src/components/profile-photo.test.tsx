import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProfilePhoto } from "./profile-photo";

import { parseTheme, type Theme } from "@/lib/theme";

/**
 * The geometry is the whole of this component: a photo in the wrong place
 * behind a frame does not look like a bug in the code, it looks like the
 * art is wrong, so it tends to get argued about rather than fixed.
 */

const theme = (photo: Record<string, unknown>): Theme => parseTheme({ photo });

const box = (c: HTMLElement) => c.firstElementChild as HTMLElement;

describe("ProfilePhoto", () => {
  it("sits the photo in the frame's aperture, as a share of the box", () => {
    // circle-ouroboros: centre 0.5042/0.4819, 0.7486 across. Centred by
    // a half translate, so left/top are the centre, not the corner.
    const { container } = render(
      <ProfilePhoto
        src="/a.jpg"
        theme={theme({ shape: "circle", frame: "circle-ouroboros" })}
        bare="w-10"
        framed="w-40"
      />
    );

    const hole = box(container).firstElementChild as HTMLElement;
    expect(hole.style.left).toBe("50.42%");
    expect(hole.style.top).toBe("48.19%");
    expect(hole.style.width).toBe("74.86%");
    expect(hole.style.height).toBe("74.86%");
    expect(hole.style.transform).toBe("translate(-50%, -50%)");
    expect(hole.className).toContain("rounded-full");
  });

  it("draws the frame over the photo, and the square box it needs", () => {
    const { container } = render(
      <ProfilePhoto
        src="/a.jpg"
        theme={theme({ shape: "portrait", frame: "portrait-baroque" })}
        bare="w-10"
        framed="w-40"
      />
    );

    expect(box(container).className).toContain("aspect-square");
    expect(box(container).className).toContain("w-40");

    const art = container.querySelector(
      'img[src="/frames/portrait-baroque.webp"]'
    );
    expect(art).not.toBeNull();
    // Over the photo, and never the thing a pointer or a reader finds.
    expect(art).toHaveAttribute("aria-hidden", "true");
    expect(art?.className).toContain("absolute");
    expect(box(container).lastElementChild).toBe(art);
  });

  it("falls back to the bare shape for a frame it cannot draw", () => {
    // A profile made on a newer app build.
    const { container } = render(
      <ProfilePhoto
        src="/a.jpg"
        theme={theme({ shape: "circle", frame: "from-a-later-release" })}
        bare="w-10"
        framed="w-40"
      />
    );

    expect(container.querySelector("img[src^='/frames/']")).toBeNull();
    expect(box(container).className).toContain("w-10");
    expect(box(container).className).toContain("rounded-full");
  });

  it("ignores a frame cut for another shape", () => {
    // A round hole over a portrait photo would show its corners.
    const { container } = render(
      <ProfilePhoto
        src="/a.jpg"
        theme={theme({ shape: "portrait", frame: "circle-noir" })}
        bare="w-10"
        framed="w-40"
      />
    );

    expect(container.querySelector("img[src^='/frames/']")).toBeNull();
    expect(box(container).className).toContain("w-10");
  });

  it("uses the bare size when there is no frame, and the framed one when there is", () => {
    // The frame is mostly art, so matching the sizes would shrink the
    // picture the moment somebody chose one.
    const plain = render(
      <ProfilePhoto
        src="/a.jpg"
        theme={theme({ shape: "circle", frame: null })}
        bare="w-10"
        framed="w-40"
      />
    );
    expect(box(plain.container).className).toContain("w-10");

    const framed = render(
      <ProfilePhoto
        src="/a.jpg"
        theme={theme({ shape: "circle", frame: "circle-noir" })}
        bare="w-10"
        framed="w-40"
      />
    );
    expect(box(framed.container).className).toContain("w-40");
  });
});
