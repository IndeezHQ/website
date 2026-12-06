import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { VinylSkin } from "./vinyl-skin";

import type { Engine } from "../use-engine";

/**
 * What turns, and what does not.
 *
 * The highlight down the record is light on the vinyl, and light does
 * not travel with the record. Spinning the photograph drags the
 * reflection round with it, which is the single thing that made this
 * read as a graphic rather than an object.
 *
 * Nothing is lost by holding it still: a record's grooves are
 * concentric, so a real one shows no rotation in them either.
 */

const engine = (playing: boolean) =>
  ({
    current: {
      songId: "s-1",
      title: "Milk",
      artistName: "Deary",
      artistProfileId: null,
      artworkKey: null,
      labelName: null,
    },
    cover: "https://signed/cover.jpg",
    playing,
    index: 0,
    tracks: [],
    loading: false,
    problem: null,
    position: 0,
    duration: 0,
    seek: () => {},
    skip: () => {},
    toggle: () => {},
  }) as unknown as Engine;

const disc = () =>
  document.querySelector('img[src="/player/vinyl.png"]') as HTMLElement;

/**
 * Every class on the photograph and on everything containing it.
 *
 * Asserting on the image alone is not enough: a spin on any ancestor
 * turns it just the same, and that is exactly how it was built the
 * first time.
 */
const spinsOverTheDisc = () => {
  for (let at: HTMLElement | null = disc(); at; at = at.parentElement) {
    if (at.className?.includes?.("spin-disc")) return true;
  }
  return false;
};

describe("the vinyl skin", () => {
  it("never spins the photograph, because the light would go round too", () => {
    render(
      <VinylSkin
        engine={engine(true)}
        accent="#E84B8A"
        onBackground={() => {}}
        onShare={() => {}}
      />
    );
    expect(spinsOverTheDisc()).toBe(false);
  });

  it("spins the label, which is the only cue a real record gives", () => {
    const { container } = render(
      <VinylSkin
        engine={engine(true)}
        accent="#E84B8A"
        onBackground={() => {}}
        onShare={() => {}}
      />
    );
    const label = container.querySelector(".spin-disc");

    expect(label).not.toBeNull();
    expect(label?.className).not.toContain("spin-paused");
    // Its own element, with no transform of its own: the centring is a
    // transform and so is the spin, and one keyframe doing both walks
    // the label off the spindle.
    expect((label as HTMLElement).style.transform).toBe("");
  });

  it("stops the label where it is when paused", () => {
    // Paused, not removed. A label that snapped back to twelve
    // o'clock on every pause would be a toy.
    const { container } = render(
      <VinylSkin
        engine={engine(false)}
        accent="#E84B8A"
        onBackground={() => {}}
        onShare={() => {}}
      />
    );
    expect(container.querySelector(".spin-disc")?.className).toContain(
      "spin-paused"
    );
  });

  it("draws the sleeve over the record, not under it", () => {
    // A disc resting on a square is not a thing anybody has seen.
    const { container } = render(
      <VinylSkin
        engine={engine(true)}
        accent="#E84B8A"
        onBackground={() => {}}
        onShare={() => {}}
      />
    );
    const stage = disc().closest("div")?.parentElement as HTMLElement;
    const children = [...stage.children];

    expect(children.indexOf(disc().parentElement as HTMLElement)).toBeLessThan(
      children.length - 1
    );
  });
});
