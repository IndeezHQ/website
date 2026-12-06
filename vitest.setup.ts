import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  /*
   * localStorage outlives a test. The player remembers its skin there,
   * so one test opening the options and picking Cassette left every
   * test after it rendering a cassette, where the Next button is
   * labelled F.FWD. The failure lands somewhere unrelated and vanishes
   * when the file is run on its own.
   */
  try {
    window.localStorage.clear();
  } catch {
    // No window in the node environment, and nothing to clear.
  }
});

/**
 * jsdom implements neither of these, and components here use both:
 * `matchMedia` for the reduced-motion checks and `IntersectionObserver` for
 * lazy video playback. Without them the components throw on mount rather than
 * failing on the thing under test.
 *
 * Skipped entirely in the node environment: the link preview image tests run
 * there, because Satori needs a real Node runtime, and there is no `window`
 * to define these on.
 */
class MockIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
}

if (typeof window !== "undefined") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
}

/**
 * jsdom has `<dialog>` but not `showModal`, `close` or the `open`
 * property behind them, so any component that opens a real dialog
 * throws on mount instead of failing on the thing under test. The
 * player's options and the dashboard's profile switcher both use one,
 * because Escape, focus trapping and the backdrop are not worth
 * hand-rolling.
 *
 * Enough of the real thing to drive: opening and closing set `open`,
 * and closing fires the `close` event the component listens for.
 */
if (typeof window !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.show = function show() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}
