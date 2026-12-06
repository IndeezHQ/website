import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FramePicker } from "./frame-picker";

/**
 * The picker's job beyond looking nice: never offer a frame that would
 * draw nothing, and never drop one it does not recognise.
 */

const radios = () =>
  screen.queryAllByRole("radio").map((r) => (r as HTMLInputElement).value);

describe("FramePicker", () => {
  it("offers only the frames cut for the chosen shape", () => {
    render(<FramePicker shape="circle" value="" onChange={() => {}} />);
    const values = radios().filter(Boolean);

    expect(values.length).toBe(5);
    expect(values.every((v) => v.startsWith("circle-"))).toBe(true);
    // Plus "none".
    expect(radios()).toContain("");
  });

  it("says so rather than showing an empty grid", () => {
    // Square and star have no frames in the app either.
    render(<FramePicker shape="square" value="" onChange={() => {}} />);
    expect(radios()).toEqual([]);
    expect(screen.getByText(/circle and portrait/i)).toBeInTheDocument();
  });

  it("keeps a key it has no art for, selected and labelled as stored", () => {
    // The app ships frames before the website gets them. Clearing one
    // here would clear it in the app on the next save.
    render(
      <FramePicker
        shape="circle"
        value="circle-from-2027"
        onChange={() => {}}
      />
    );

    const kept = screen.getByDisplayValue("circle-from-2027");
    expect((kept as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText("circle-from-2027")).toBeInTheDocument();
  });

  it("shows each frame rather than naming it", () => {
    render(<FramePicker shape="portrait" value="" onChange={() => {}} />);
    const art = document.querySelectorAll("img[src^='/frames/']");
    expect(art.length).toBe(37);
  });
});
