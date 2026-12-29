"use client";

import { Chrome, usePlayerChrome } from "./chrome";
import { ModeSheet } from "./mode-sheet";
import { Skin } from "./skins";
import { TopBar } from "./top-bar";
import { usePlayerEngine } from "./use-engine";

import type { Identity } from "@/lib/identity";
import type { Track } from "@/lib/track";

/**
 * Liked Songs: the queue, one track at a time.
 *
 * The record is the page. A mode pill and a hamburger across the top
 * and nothing else: which mode, which profile, how many songs are
 * saved, which skin, which video are all one tap away and none of
 * them is worth a row of pills over the artwork.
 *
 * Background, skin and queue are three layers that know nothing about
 * each other, which is the app's model. The engine owns the audio and
 * the skins are only chrome, so changing either mid-song does not
 * interrupt it: it would be very easy to put the `<audio>` inside a
 * skin and lose it on every swap.
 */
export function Player({
  tracks,
  profileId,
  accent,
  identities,
}: {
  tracks: Track[];
  profileId: string;
  accent: string;
  identities: Identity[];
}) {
  /* Opens on the first track. With no list there is nothing to pick
     from, so a player showing nothing would just look broken. Cued,
     not playing: a browser will not start audio without a gesture. */
  const engine = usePlayerEngine(tracks, tracks.length ? 0 : null);
  const chrome = usePlayerChrome(profileId);

  if (!tracks.length) {
    return (
      <p className="text-muted text-sm leading-relaxed">
        Nothing saved yet. Like a song in the Indeez app and it turns up here.
      </p>
    );
  }

  return (
    <div className="flex min-h-[70vh] flex-col gap-6">
      <Chrome chrome={chrome} />
      <ModeSheet
        open={chrome.modeSheet}
        onClose={chrome.closeMode}
        mode="liked"
        identities={identities}
        activeId={profileId}
      />

      <TopBar
        mode="Liked Songs"
        likedCount={null}
        onMode={chrome.openMode}
        onOptions={chrome.openOptions}
        accent={accent}
      />

      <div className="mx-auto w-full max-w-[380px] flex-1">
        <Skin
          which={chrome.skin}
          engine={engine}
          accent={accent}
          onBackground={chrome.openOptions}
          onShare={() => {}}
          onMode={chrome.openMode}
        />
      </div>

      {/*
        Outside every skin, on purpose. It is the one thing that must
        survive a change of chrome, and a skin that owned it would stop
        the music every time somebody tried a different look.
      */}
      <audio {...engine.audioProps} />
    </div>
  );
}
