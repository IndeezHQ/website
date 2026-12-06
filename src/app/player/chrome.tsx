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
 * Everything the skins sit on: the video, the sheets, and the state
 * behind both.
 *
 * Returned as a bundle rather than rendered here, because the top bar
 * and the skins both need to open things and the player owns where
 * they go on the page.
 */
export function usePlayerChrome(profileId: string) {
  const chrome = useChrome(profileId);
  const [options, setOptions] = useState(false);
  const [mode, setMode] = useState(false);

  return {
    ...chrome,
    options,
    openOptions: () => setOptions(true),
    closeOptions: () => setOptions(false),
    modeSheet: mode,
    openMode: () => setMode(true),
    closeMode: () => setMode(false),
  };
}

export function Chrome({
  chrome,
}: {
  chrome: ReturnType<typeof usePlayerChrome>;
}) {
  return (
    <>
      <BackgroundVideo id={chrome.backgroundId} />
      <ChromePicker
        open={chrome.options}
        onClose={chrome.closeOptions}
        skin={chrome.skin}
        onSkin={chrome.setSkin}
        backgroundId={chrome.backgroundId}
        onBackground={chrome.setBackground}
      />
    </>
  );
}
