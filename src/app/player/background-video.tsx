"use client";

import { useEffect, useRef } from "react";

import { background, backgroundUrl } from "@/lib/player-chrome";

/**
 * The looping video behind the player.
 *
 * The same files the app plays, straight off the public bucket, so this
 * is parity rather than a copy of the idea.
 *
 * Nothing is loaded until somebody picks one. They run from 1.6MB to
 * 14.3MB and a player that spends fourteen megabytes before it has
 * played a note is a worse player, however good the video is.
 *
 * Paused, not hidden, under reduce-motion. The scrim stays either way:
 * white text over an unknown video is a gamble, and these range from a
 * black starfield to white rain.
 */
export function BackgroundVideo({ id }: { id: string | null }) {
  const video = useRef<HTMLVideoElement>(null);
  const chosen = background(id);

  /*
   * Muted imperatively, which looks redundant next to the `muted` prop
   * below and is not: React sets it as a DOM property and does not
   * reflect it to the attribute, and the browser decides whether a
   * video may autoplay from the attribute. Without this line the
   * background loads, reaches readyState 4, and sits on frame one.
   *
   * The retry on `canplay` is for the other half of it: play() called
   * against a source that has only just been set rejects with an
   * AbortError, and a catch then swallows the fact that nothing is
   * moving.
   */
  useEffect(() => {
    const element = video.current;
    if (!element) return;

    element.muted = true;

    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (quiet.matches) element.pause();
      else void element.play().catch(() => {});
    };

    apply();
    element.addEventListener("canplay", apply);
    quiet.addEventListener("change", apply);
    return () => {
      element.removeEventListener("canplay", apply);
      quiet.removeEventListener("change", apply);
    };
  }, [id]);

  if (!chosen) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <video
        key={chosen.id}
        ref={video}
        src={backgroundUrl(chosen.file)}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/55" />
    </div>
  );
}
