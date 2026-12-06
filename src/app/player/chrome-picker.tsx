"use client";

import { BACKGROUNDS, SKINS, type SkinKey } from "@/lib/player-chrome";

/**
 * Pick the look and what is behind it.
 *
 * Two independent choices, as in the app: any skin over any background.
 * Swapping either never touches the audio, because neither of them owns
 * the element.
 *
 * Backgrounds are off until somebody chooses one. They are 1.6MB to
 * 14.3MB of video, and a player that spends that before it has played a
 * note is a worse player however good the video is.
 */
export function ChromePicker({
  skin,
  onSkin,
  backgroundId,
  onBackground,
}: {
  skin: SkinKey;
  onSkin: (next: SkinKey) => void;
  backgroundId: string | null;
  onBackground: (next: string | null) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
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
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-faint w-20 shrink-0 text-xs tracking-wide uppercase">
        {label}
      </span>
      {children}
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
