"use client";

import { Chrome, useChrome } from "./chrome";
import { Skin } from "./skins";
import { Transport } from "./transport-icons";
import { usePlayerEngine, type Engine } from "./use-engine";

import { RemoteImage } from "@/components/remote-image";
import type { Track } from "@/lib/track";

/**
 * Background, skin, queue.
 *
 * Three layers that know nothing about each other, which is the app's
 * model: any skin over any background playing anything. The engine owns
 * the audio and the skins are only chrome, so changing either mid-song
 * does not interrupt it. That is worth protecting; it would be very easy
 * to put the `<audio>` inside a skin and lose it on every swap.
 */
export function Player({
  tracks,
  profileId,
}: {
  tracks: Track[];
  profileId: string;
}) {
  const engine = usePlayerEngine(tracks);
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

      {engine.current ? (
        <div className="mx-auto w-full max-w-[380px]">
          <Skin which={chrome.skin} engine={engine} />
        </div>
      ) : (
        <p className="text-muted text-center text-sm">
          Pick something to play.
        </p>
      )}

      <Queue engine={engine} />

      {/*
        Outside every skin, on purpose. It is the one thing that must
        survive a change of chrome, and a skin that owned it would stop
        the music every time somebody tried a different look.
      */}
      <audio {...engine.audioProps} />
    </div>
  );
}

function Queue({ engine }: { engine: Engine }) {
  const { tracks, index, playing, artwork } = engine;

  return (
    <ol className="border-line-soft divide-line-soft divide-y border-y">
      {tracks.map((track, at) => (
        /* Keyed by position, not song: a queue is allowed to hold the
           same track twice and two rows with one key is a React bug that
           shows up as a row going missing. */
        <li key={`${at}-${track.songId}`}>
          <button
            type="button"
            onClick={() => (at === index ? engine.toggle() : engine.goTo(at))}
            aria-current={at === index ? "true" : undefined}
            className="hover:bg-surface/70 flex w-full items-center gap-4 px-2 py-3 text-left transition-colors"
          >
            <span
              className={`w-5 shrink-0 text-center text-xs tabular-nums ${
                at === index ? "text-accent" : "text-faint"
              }`}
            >
              {at === index && playing ? (
                <Transport name="play" className="mx-auto size-2.5" />
              ) : (
                at + 1
              )}
            </span>

            <span className="size-10 shrink-0 overflow-hidden rounded">
              <RemoteImage
                src={artwork.get(track.songId) ?? null}
                alt=""
                className="h-full w-full object-cover"
              />
            </span>

            <span className="min-w-0 flex-1">
              <span
                className={`block truncate text-sm ${
                  at === index ? "text-accent" : "text-fg"
                }`}
              >
                {track.title}
              </span>
              <span className="text-muted block truncate text-xs">
                {track.artistName}
                {track.labelName ? ` · ${track.labelName}` : ""}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
