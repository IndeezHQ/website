"use client";

import type { Engine } from "./use-engine";

/**
 * The verdict: the two gestures that mean something.
 *
 * On a phone the card is swiped up to like and down to pass. Here they
 * are buttons, which is the whole of the difference; the app's own
 * prev/next buttons sit beside the swipe already.
 *
 * Playing, pausing and turning the deck belong to the skin, which draws
 * its own transport. These two do not: they are a judgement rather than
 * a control, and they are permanent until undone.
 *
 * Next is deliberately not here. Skipping a card says nothing to the
 * server and the song comes round again; passing takes it out of this
 * profile's discovery for good. Wiring the two together would burn
 * through somebody's feed without them having said anything.
 */
export function DiscoveryControls({
  engine,
  busy,
  onLike,
  onPass,
}: {
  engine: Engine;
  busy: boolean;
  onLike: () => void;
  onPass: () => void;
}) {
  const off = busy || engine.index === null;

  return (
    <div className="flex items-center justify-center gap-4">
      <Verdict label="Dislike" tone="pass" onClick={onPass} disabled={off}>
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </Verdict>

      <Verdict label="Like" tone="like" onClick={onLike} disabled={off}>
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
          <path
            d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 5.8-8.5 11.3-8.5 11.3z"
            fill="currentColor"
          />
        </svg>
      </Verdict>
    </div>
  );
}

function Verdict({
  label,
  onClick,
  disabled,
  tone,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone: "like" | "pass";
  children: React.ReactNode;
}) {
  /* The app grows a heart or a cross under the drag. A button cannot do
     that, so the colour arrives on hover and press instead. */
  const paint =
    tone === "like"
      ? "border-line text-muted hover:border-rose-400/60 hover:bg-rose-500/15 hover:text-rose-400"
      : "border-line text-muted hover:border-fg/40 hover:bg-white/10 hover:text-white";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`grid size-14 place-items-center rounded-full border transition active:scale-95 disabled:opacity-30 ${paint}`}
    >
      {children}
    </button>
  );
}
