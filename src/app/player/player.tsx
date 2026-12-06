"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { logPlay, resolveArtwork, resolveStreams } from "./actions";
import { Transport, type TransportName } from "./transport-icons";

import { RemoteImage } from "@/components/remote-image";
import type { Track } from "@/lib/track";

/**
 * The web player.
 *
 * One `<audio>` element and a queue held in this component, which is the
 * whole architecture. The app keeps its queue in client state too and
 * there is no now-playing record on the server, so the web does not and
 * cannot resume where the phone left off. That is a real difference
 * rather than a thing left to do, and the page says so.
 *
 * Two rules it exists to honour:
 *
 * **A play is logged once, when audio actually begins.** The `playing`
 * event, not a click: a track somebody skips past before it starts is not
 * a play, and neither is scrubbing, which fires `playing` again. The
 * guard is a single song id rather than a set, so putting a song on again
 * later counts again, which is what the app does.
 *
 * **URLs are resolved in batches and never through `songs-stream`.** They
 * last five minutes, so one sitting with a long queue will outlive
 * several of them. Re-resolving writes nothing, which is the only reason
 * refreshing an expired URL does not quietly add a play.
 */

type Cached = { url: string; expiresAt: number };

export function Player({ tracks }: { tracks: Track[] }) {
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

  const [index, setIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  /** Cover art for the whole list, by song. Absent means no cover. */
  const [artwork, setArtwork] = useState(new Map<string, string>());
  const artworkExpiry = useRef(0);
  /** One artwork fetch at a time, however often this effect re-runs. */
  const fetchingArt = useRef(false);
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
    if (Date.now() < artworkExpiry.current) return;

    fetchingArt.current = true;
    void (async () => {
      try {
        const pages = [];
        for (let at = 0; at < tracks.length; at += 500) {
          pages.push(tracks.slice(at, at + 500).map((t) => t.songId));
        }

        const answers = await Promise.all(pages.map(resolveArtwork));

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

  if (!tracks.length) {
    return (
      <p className="text-muted text-sm leading-relaxed">
        Nothing saved yet. Like a song in the Indeez app and it turns up here.
      </p>
    );
  }

  return (
    <div>
      <ol className="border-line-soft divide-line-soft divide-y border-y">
        {tracks.map((track, at) => (
          /* Keyed by position, not song: a queue is allowed to hold the
             same track twice and two rows with one key is a React bug
             that shows up as a row going missing. */
          <li key={`${at}-${track.songId}`}>
            <button
              type="button"
              onClick={() => (at === index ? toggle() : goTo(at))}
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

      {current && (
        <NowPlaying
          track={current}
          artwork={artwork.get(current.songId) ?? null}
          playing={playing}
          loading={loading}
          problem={problem}
          position={position}
          duration={duration}
          hasPrevious={index !== null && index > 0}
          hasNext={index !== null && index < tracks.length - 1}
          onToggle={toggle}
          onSkip={skip}
          onSeek={(to) => {
            const element = audio.current;
            if (element) element.currentTime = to;
          }}
        />
      )}

      <audio
        ref={audio}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        /* Not onPlay: that fires on the intent. This fires when sound is
           actually coming out, which is what a play count means. */
        onPlaying={() => {
          const songId = current?.songId;
          if (songId && logged.current !== songId) {
            logged.current = songId;
            void logPlay(songId);
          }
        }}
        /* A replaced URL starts at zero, so the position is put back as
           soon as the browser knows how long the thing is. */
        onLoadedMetadata={(e) => {
          if (resumeAt.current > 0) {
            e.currentTarget.currentTime = resumeAt.current;
            resumeAt.current = 0;
          }
        }}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => skip(1)}
        /* Usually a 403 on a signature that ran out mid-track, which
           is recoverable. See recover(). */
        onError={() => void recover()}
      />
    </div>
  );
}

function NowPlaying({
  track,
  artwork,
  playing,
  loading,
  problem,
  position,
  duration,
  hasPrevious,
  hasNext,
  onToggle,
  onSkip,
  onSeek,
}: {
  track: Track;
  artwork: string | null;
  playing: boolean;
  loading: boolean;
  problem: string | null;
  position: number;
  duration: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onToggle: () => void;
  onSkip: (by: number) => void;
  onSeek: (to: number) => void;
}) {
  return (
    <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 border-t backdrop-blur">
      <div className="mx-auto flex w-full max-w-4xl items-center gap-4 px-5 py-3 sm:px-8">
        <div className="size-14 shrink-0 overflow-hidden rounded-lg">
          <RemoteImage
            src={artwork}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{track.title}</p>
          <p className="text-muted truncate text-xs">{track.artistName}</p>

          {problem ? (
            <p className="text-accent mt-1 text-xs">{problem}</p>
          ) : (
            <span className="mt-2 flex items-center gap-2">
              <span className="text-faint w-9 text-right text-[0.65rem] tabular-nums">
                {clock(position)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={1}
                value={Math.min(position, duration || 0)}
                onChange={(e) => onSeek(Number(e.target.value))}
                disabled={!duration}
                aria-label="Position"
                className="accent-accent min-w-0 flex-1"
              />
              <span className="text-faint w-9 text-[0.65rem] tabular-nums">
                {clock(duration)}
              </span>
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Control
            label="Previous"
            icon="previous"
            onClick={() => onSkip(-1)}
            disabled={!hasPrevious}
          />
          <Control
            label={playing ? "Pause" : "Play"}
            icon={playing ? "pause" : "play"}
            onClick={onToggle}
            disabled={loading}
            primary
          />
          <Control
            label="Next"
            icon="next"
            onClick={() => onSkip(1)}
            disabled={!hasNext}
          />
        </div>
      </div>
    </div>
  );
}

function Control({
  label,
  icon,
  onClick,
  disabled,
  primary,
}: {
  label: string;
  icon: TransportName;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`grid place-items-center rounded-full transition-colors disabled:opacity-30 ${
        primary ? "bg-fg text-bg size-10" : "hover:bg-fg/10 text-muted size-9"
      }`}
    >
      <Transport name={icon} className={primary ? "size-4" : "size-3.5"} />
    </button>
  );
}

/** m:ss, and a dash while the browser still has no idea how long it is. */
function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
