"use client";

/**
 * The only chrome on the player.
 *
 * A mode pill on the left, the liked counter and a hamburger on the
 * right, and that is all: the app puts these three in the same place on
 * every skin so the controls do not move when the look does.
 *
 * Everything that used to sit here in rows of pills (which mode, which
 * profile, how many songs are saved) is behind one of those two
 * buttons now. The record is the page.
 */
export function TopBar({
  mode,
  likedCount,
  onMode,
  onOptions,
  accent,
}: {
  mode: string;
  likedCount: number | null;
  onMode: () => void;
  onOptions: () => void;
  accent: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <button
        type="button"
        onClick={onMode}
        aria-label={`Playback mode: ${mode}. Change it.`}
        className="flex items-center gap-1.5 rounded-full bg-black/40 px-3.5 py-2 text-xs font-bold tracking-[0.5px] text-white backdrop-blur transition-colors hover:bg-black/60"
      >
        {mode}
        <svg viewBox="0 0 24 24" aria-hidden className="size-3.5">
          <path
            d="M6 9.5l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </button>

      <div className="flex items-center gap-2">
        {/* Only meaningful in Discovery, where the number is going up. */}
        {likedCount !== null && (
          <span className="flex items-center gap-1 rounded-full bg-black/40 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="text-accent size-3.5"
            >
              <path
                d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 5.8-8.5 11.3-8.5 11.3z"
                fill="currentColor"
              />
            </svg>
            {likedCount}
          </span>
        )}

        <button
          type="button"
          onClick={onOptions}
          aria-label="Player options"
          className="grid size-11 place-items-center rounded-full bg-black/40 backdrop-blur transition-colors hover:bg-black/60"
          style={{ color: accent }}
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-5">
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
