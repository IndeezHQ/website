"use client";

import { Chrome, useChrome } from "./chrome";
import { Skin } from "./skins";
import { usePlayerEngine } from "./use-engine";

import type { Track } from "@/lib/track";

/**
 * Liked Songs: the queue, one track at a time.
 *
 * Background, skin and queue are three layers that know nothing about
 * each other, which is the app's model: any look over any video playing
 * anything. The engine owns the audio and the skins are only chrome, so
 * changing either mid-song does not interrupt it. That is worth
 * protecting; it would be very easy to put the `<audio>` inside a skin
 * and lose it on every swap.
 *
 * There is no list of tracks under it. The app does not have one: the
 * player is the record or the cassette, you skip through, and the title
 * is on the card. A scrolling list of everything you have ever liked
 * underneath all that is a different product.
 */
export function Player({
  tracks,
  profileId,
}: {
  tracks: Track[];
  profileId: string;
}) {
  /* Opens on the first track. With no list there is nothing to pick
     from, so a player showing nothing would just look broken. Cued,
     not playing: a browser will not start audio without a gesture. */
  const engine = usePlayerEngine(tracks, tracks.length ? 0 : null);
  const chrome = useChrome(profileId);

  if (!tracks.length) {
    return (
      <p className="text-muted text-sm leading-relaxed">
        Nothing saved yet. Like a song in the Indeez app and it turns up here.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <Chrome chrome={chrome} />

      <div className="mx-auto w-full max-w-[380px]">
        <Skin which={chrome.skin} engine={engine} />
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
