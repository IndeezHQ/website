"use client";

import { useState } from "react";

import { BackgroundVideo } from "./background-video";
import { ChromePicker, OptionsButton } from "./chrome-picker";
import { useRemembered } from "./remembered";

import { background, isSkin, type SkinKey } from "@/lib/player-chrome";

/**
 * The look, shared by both modes.
 *
 * Liked Songs and Discovery are the same player with different things
 * in the queue, so the skin and the background belong to neither of
 * them. Keeping this in one place is also what stops the two drifting
 * into offering different skins.
 *
 * Per profile, because somebody's fan profile and the label they run
 * are different places with different music in them.
 */
export function useChrome(profileId: string) {
  const [skin, setSkin] = useRemembered<SkinKey>(
    `indeez.player.skin.${profileId}`,
    "default",
    isSkin
  );
  const [backgroundId, setBackground] = useRemembered<string | null>(
    `indeez.player.background.${profileId}`,
    null,
    (v) => background(v) !== null
  );

  return { skin, setSkin, backgroundId, setBackground };
}

/**
 * The background, and the way in to changing it.
 *
 * Only the hamburger is on the page. Everything else lives in the
 * dialog, which is how the app does it and what stops the player
 * looking like a settings screen with a record at the bottom of it.
 */
export function Chrome({ chrome }: { chrome: ReturnType<typeof useChrome> }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <BackgroundVideo id={chrome.backgroundId} />

      <div className="flex justify-end">
        <OptionsButton onClick={() => setOpen(true)} />
      </div>

      <ChromePicker
        open={open}
        onClose={() => setOpen(false)}
        skin={chrome.skin}
        onSkin={chrome.setSkin}
        backgroundId={chrome.backgroundId}
        onBackground={chrome.setBackground}
      />
    </>
  );
}
