"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { logPlay, resolveArtwork, resolveStreams } from "./actions";

import { ARTWORK_PAGE, inPages } from "@/lib/player-chrome";
import type { Track } from "@/lib/track";

/**
 * The player, without any of the look.
 *
 * One `<audio>` element and a queue, which is the whole architecture.
 * The skins are chrome over this and can be swapped mid-song without the
 * engine noticing, because none of them owns the element.
 *
 * Two rules it exists to honour:
 *
 * **A play is logged once, when audio actually begins.** The `playing`
 * event, not a click: a track somebody skips past before it starts is
 * not a play, and neither is scrubbing, which fires `playing` again. The
 * guard is a single song id rather than a set, so putting a song on
 * again later counts again, which is what the app does.
 *
 * **URLs are resolved in batches and never through `songs-stream`.**
 * They last five minutes, so one sitting with a long queue will outlive
 * several of them. Re-resolving writes nothing, which is the only reason
 * refreshing an expired URL does not quietly add a play.
 *
 * The app's queue is client state too, and nothing records a now playing
 * track anywhere, so this cannot resume where a phone left off.
 */

type Cached = { url: string; expiresAt: number };

export type Engine = ReturnType<typeof usePlayerEngine>;

export function usePlayerEngine(
  tracks: Track[],
  /**
   * Which track to start on, or null for none.
   *
   * Liked Songs starts on nothing: it is a list, and you pick. The
   * Discovery deck starts on the first card, because a deck with
   * nothing selected shows nothing at all and the buttons that judge
   * it are disabled.
   *
   * Only read on the first render, which is the point: it is a
   * starting position, not a controlled one.
   */
  startAt: number | null = null
) {
  const audio = useRef<HTMLAudioElement>(null);
  const cache = useRef(new Map<string, Cached>());
  /** The song whose play has already been counted. Null between tracks. */
  const logged = useRef<string | null>(null);
  /** Bumped on every track change so a slow resolve cannot win a race. */
  const generation = useRef(0);
  /** Where to pick up again after a URL has been replaced underneath. */
  const resumeAt = useRef(0);
  /** When the last recovery ran, so a dead song cannot spin. */
  const lastRecovery = useRef(0);

  const [index, setIndex] = useState<number | null>(startAt);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  /** Cover art for the whole list, by song. Absent means no cover. */
  const [artwork, setArtwork] = useState(new Map<string, string>());
  const artworkExpiry = useRef(0);
  /** One artwork fetch at a time, however often this effect re-runs. */
  const fetchingArt = useRef(false);
  /**
   * Songs we have already asked about.
   *
   * Not the same as songs we have a cover for: a song with no cover of
   * its own comes back absent, and asking again every render because
   * the map has no entry for it would be an endless round trip.
   */
  const askedArt = useRef(new Set<string>());
  const [problem, setProblem] = useState<string | null>(null);

  const current = index === null ? null : (tracks[index] ?? null);

  /** Resolves anything missing or expired, in one call. */
  const ensure = useCallback(async (ids: (string | null)[]) => {
    const now = Date.now();
    const need = ids.filter((id): id is string => {
      if (!id) return false;
      const held = cache.current.get(id);
      return !held || held.expiresAt <= now;
    });
    if (!need.length) return;

    const { urls, expiresAt } = await resolveStreams(need);
    for (const u of urls) {
      cache.current.set(u.songId, { url: u.url, expiresAt });
    }
  }, []);

  /**
   * Move to a track.
   *
   * Every way of changing track goes through here, including the end of
   * the last one, so the clearing happens once and in an event rather
   * than in the effect below. An effect that calls setState on its way
   * in is a cascading render, and React says so.
   */
  const goTo = useCallback((at: number) => {
    setIndex(at);
    setProblem(null);
    setLoading(true);
    setPosition(0);
    setDuration(0);
  }, []);

  /* Load whatever is current, and warm the one after it in the same call.
     Prefetching is free of charge here only because the batch function
     records no play. */
  useEffect(() => {
    const element = audio.current;
    if (!element || index === null) return;

    const track = tracks[index];
    if (!track) return;

    /* Refs, not state: a new track has not been counted yet, and a
       resolve that finishes after somebody has skipped on must not win. */
    const mine = ++generation.current;
    logged.current = null;

    void (async () => {
      await ensure([track.songId, tracks[index + 1]?.songId ?? null]);
      if (generation.current !== mine) return;

      const held = cache.current.get(track.songId);
      setLoading(false);

      if (!held) {
        setProblem("Could not load that one.");
        setPlaying(false);
        return;
      }

      element.src = held.url;
      try {
        await element.play();
      } catch {
        // Usually the browser refusing to start without a gesture. The
        // track is cued and the play button will work.
        if (generation.current === mine) setPlaying(false);
      }
    })();
  }, [index, tracks, ensure]);

  /*
   * Artwork for the whole list, in one call per five hundred songs.
   *
   * Signed URLs, not images: the covers themselves are lazy, so a long
   * library costs one round trip and only fetches what somebody scrolls
   * to. If libraries ever get big enough for the JSON to matter, a
   * visible-slice fetch would go here.
   *
   * Guarded by a flag rather than by the clock. An earlier version
   * pushed the expiry forward before fetching, which read as "already
   * done" to React's second pass in development and threw the answer
   * away every time: no covers at all, and nothing in the console.
   *
   * Re-run when the hour is up, using a track change as the heartbeat
   * rather than a timer. Resolving records nothing.
   */
  useEffect(() => {
    if (!tracks.length || fetchingArt.current) return;

    /* Either the hour is up, or the queue has grown: a Discovery refill
       appends cards nobody has asked about yet. */
    const fresh = tracks.filter((t) => !askedArt.current.has(t.songId));
    if (!fresh.length && Date.now() < artworkExpiry.current) return;

    fetchingArt.current = true;
    void (async () => {
      try {
        const ids = tracks.map((t) => t.songId);
        for (const id of ids) askedArt.current.add(id);

        const answers = await Promise.all(
          inPages(ids, ARTWORK_PAGE).map(resolveArtwork)
        );

        const next = new Map<string, string>();
        let soonest = Infinity;
        for (const { urls, expiresAt } of answers) {
          for (const u of urls) next.set(u.songId, u.url);
          soonest = Math.min(soonest, expiresAt);
        }

        /* Every page has to have answered before the hour is banked. One
           that failed came back with no expiry at all, so the whole lot
           is retried shortly rather than left short of covers until the
           hour is out. */
        artworkExpiry.current =
          Number.isFinite(soonest) && soonest > 0
            ? soonest
            : Date.now() + 60_000;

        setArtwork(next);
      } finally {
        fetchingArt.current = false;
      }
    })();
  }, [tracks, index]);

  const skip = useCallback(
    (by: number) => {
      if (index === null) return;
      const next = index + by;
      if (next >= 0 && next < tracks.length) goTo(next);
    },
    [index, tracks.length, goTo]
  );

  /**
   * The signature expired while the track was still playing.
   *
   * URLs last five minutes and plenty of songs do not, so this is an
   * ordinary event rather than a failure: the range request the browser
   * makes to carry on, or to seek, comes back 403 and the element
   * errors. A fresh URL and the position put back is all it needs, and
   * because the batch function records nothing, the same song does not
   * get counted twice for having been resolved twice.
   */
  const recover = useCallback(async () => {
    const element = audio.current;
    if (!element || !current) return;

    // A song that is genuinely gone would otherwise error, refetch,
    // error, forever.
    if (Date.now() - lastRecovery.current < 5000) {
      setProblem("Could not load that one.");
      return;
    }
    lastRecovery.current = Date.now();

    const at = element.currentTime;
    const wasPlaying = !element.paused;
    cache.current.delete(current.songId);
    await ensure([current.songId]);

    const held = cache.current.get(current.songId);
    if (!held) {
      setProblem("Could not load that one.");
      return;
    }

    resumeAt.current = at;
    element.src = held.url;
    if (wasPlaying) await element.play().catch(() => setPlaying(false));
  }, [current, ensure]);

  const toggle = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    if (element.paused) void element.play().catch(() => setPlaying(false));
    else element.pause();
  }, []);

  /* The OS controls: lock screen, headphone buttons, the media key on a
     keyboard. Cheap, and the alternative is a player the hardware cannot
     drive. */
  useEffect(() => {
    const session = navigator.mediaSession;
    if (!session || !current) return;

    const cover = artwork.get(current.songId);
    session.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artistName,
      album: current.labelName ?? undefined,
      artwork: cover ? [{ src: cover, sizes: "160x160" }] : undefined,
    });

    session.setActionHandler("play", toggle);
    session.setActionHandler("pause", toggle);
    session.setActionHandler("nexttrack", () => skip(1));
    session.setActionHandler("previoustrack", () => skip(-1));

    return () => {
      session.setActionHandler("play", null);
      session.setActionHandler("pause", null);
      session.setActionHandler("nexttrack", null);
      session.setActionHandler("previoustrack", null);
    };
  }, [current, artwork, toggle, skip]);

  const seek = useCallback((to: number) => {
    const element = audio.current;
    if (element) element.currentTime = to;
  }, []);

  /** Back to the start and stopped, which is what a deck's stop key does. */
  const stop = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    element.pause();
    element.currentTime = 0;
  }, []);

  const [muted, setMuted] = useState(false);
  const mute = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    element.muted = !element.muted;
    setMuted(element.muted);
  }, []);

  /*
   * The element itself belongs to whoever renders the chrome, so the
   * handlers travel with it rather than the engine reaching for a node
   * it did not create.
   */
  const audioProps = {
    ref: audio,
    preload: "auto" as const,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    /* Not onPlay: that fires on the intent. This fires when sound is
       actually coming out, which is what a play count means. */
    onPlaying: () => {
      const songId = current?.songId;
      if (songId && logged.current !== songId) {
        logged.current = songId;
        void logPlay(songId);
      }
    },
    /* A replaced URL starts at zero, so the position is put back as
       soon as the browser knows how long the thing is. */
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      if (resumeAt.current > 0) {
        e.currentTarget.currentTime = resumeAt.current;
        resumeAt.current = 0;
      }
    },
    onTimeUpdate: (e: React.SyntheticEvent<HTMLAudioElement>) =>
      setPosition(e.currentTarget.currentTime),
    onDurationChange: (e: React.SyntheticEvent<HTMLAudioElement>) =>
      setDuration(e.currentTarget.duration || 0),
    onEnded: () => skip(1),
    /* Usually a 403 on a signature that ran out mid-track, which is
       recoverable. See recover(). */
    onError: () => void recover(),
  };

  return {
    tracks,
    index,
    current,
    playing,
    loading,
    problem,
    position,
    duration,
    muted,
    artwork,
    cover: current ? (artwork.get(current.songId) ?? null) : null,
    goTo,
    skip,
    toggle,
    seek,
    stop,
    mute,
    audioProps,
  };
}
