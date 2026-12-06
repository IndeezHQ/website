"use client";

import { useEffect, useRef } from "react";

import { BACKGROUNDS, SKINS, type SkinKey } from "@/lib/player-chrome";

/**
 * Pick the look and what is behind it.
 *
 * Two independent choices, as in the app: any skin over any background.
 * Swapping either never touches the audio, because neither of them owns
 * the element.
 *
 * In a dialog behind a hamburger, as the app does it, and not laid out
 * down the page. Fourteen pills above the record is a settings screen
 * with a player at the bottom of it; these are things you choose once
 * and then want out of the way.
 *
 * A real `<dialog>`, so Escape closes it, focus is trapped and the
 * backdrop is the browser's. None of that is worth hand-rolling.
 *
 * Backgrounds are off until somebody chooses one. They are 1.6MB to
 * 14.3MB of video, and a player that spends that before it has played a
 * note is a worse player however good the video is.
 */
export function ChromePicker({
  open,
  onClose,
  skin,
  onSkin,
  backgroundId,
  onBackground,
}: {
  open: boolean;
  onClose: () => void;
  skin: SkinKey;
  onSkin: (next: SkinKey) => void;
  backgroundId: string | null;
  onBackground: (next: string | null) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Clicking the backdrop is the dialog itself; a click inside
      // lands on a child, so comparing targets tells them apart.
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="bg-surface border-line text-fg w-full max-w-lg rounded-2xl border p-0 backdrop:bg-black/70"
      aria-labelledby="player-options-title"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="player-options-title"
              className="text-lg font-semibold tracking-tight"
            >
              Player options
            </h2>
            <p className="text-muted mt-1 text-sm">
              Changing either keeps the music going.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-faint hover:text-fg text-sm transition-colors"
          >
            Close
          </button>
        </div>

        <Row label="Skin">
          {SKINS.map((s) => (
            <Pill
              key={s.key}
              on={s.key === skin}
              onClick={() => onSkin(s.key)}
              title={s.note}
              /* Winamp is a desktop idea. A 1992 window does not want a
               phone, so it is not offered on one. */
              className={s.wideOnly ? "hidden sm:inline-flex" : undefined}
            >
              {s.label}
            </Pill>
          ))}
        </Row>

        <Row label="Background">
          <Pill on={backgroundId === null} onClick={() => onBackground(null)}>
            None
          </Pill>
          {BACKGROUNDS.map((b) => (
            <Pill
              key={b.id}
              on={b.id === backgroundId}
              onClick={() => onBackground(b.id)}
            >
              {b.label}
            </Pill>
          ))}
        </Row>
      </div>
    </dialog>
  );
}

/** Three lines, top right, as the app has it. */
export function OptionsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Player options"
      className="border-line text-muted hover:border-fg/30 hover:text-fg grid size-9 place-items-center rounded-full border transition-colors"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4">
        <path
          d="M4 7h16M4 12h16M4 17h16"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </button>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-faint text-xs tracking-wide uppercase">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Pill({
  on,
  onClick,
  title,
  className = "",
  children,
}: {
  on: boolean;
  onClick: () => void;
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1 text-xs transition-colors ${
        on
          ? "border-accent bg-accent/15 text-fg"
          : "border-line text-muted hover:border-fg/30"
      } ${className}`}
    >
      {children}
    </button>
  );
}
