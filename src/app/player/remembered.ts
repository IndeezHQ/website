"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A choice the browser remembers, per profile.
 *
 * Deliberately local, and deliberately temporary. The app persists the
 * skin and the background **on the profile** (`designVariant`,
 * `backgroundVideoId`), so these should follow somebody from a phone to
 * a desktop once the web knows where those live. There is no
 * `player_settings` table, which leaves `theme_config`, and writing a
 * guessed key into a blob the app owns is the kind of mistake that is
 * invisible until it collides. So: local until that is answered, and
 * one module to change when it is.
 *
 * Read through `useSyncExternalStore` rather than an effect, which is
 * what it is for: the server has no localStorage, so the server
 * snapshot is the fallback and the client's first paint is the stored
 * value, with no mismatch and no flash of the default.
 */

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Another tab, same person. The event does not fire in the tab that
  // wrote, which is why writes notify locally as well.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Private browsing, or storage turned off.
    return null;
  }
}

export function useRemembered<T extends string | null>(
  key: string,
  fallback: T,
  accepts: (value: string) => boolean
): [T, (next: T) => void] {
  const held = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null
  );

  const remember = useCallback(
    (next: T) => {
      try {
        if (next === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, next);
      } catch {
        // Not worth telling anybody, but the listeners still fire so the
        // choice applies for this visit.
      }
      for (const notify of listeners) notify();
    },
    [key]
  );

  // Validated on the way out, not on the way in: what is in storage was
  // put there by a build that may have offered skins this one does not.
  return [held !== null && accepts(held) ? (held as T) : fallback, remember];
}
