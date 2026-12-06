"use client";

import { frame, framePath, framesForShape } from "@/lib/frames";

/**
 * Pick a frame by looking at it, same as the font picker and for the
 * same reason: a list of names like "Ossuary" and "Verdigris" tells
 * nobody what they are about to put around their face.
 *
 * Each frame is cut for one photo shape, so the grid follows the shape
 * above it. Square and star have no frames, which is the app's position
 * rather than something missing here, and the note says so.
 *
 * A key we have no art for is kept rather than dropped. It means the app
 * has frames this build does not, and quietly clearing somebody's choice
 * because the website is behind would be the worse failure.
 */
export function FramePicker({
  shape,
  value,
  onChange,
}: {
  shape: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const options = framesForShape(shape);
  const unknown = value && !frame(value) ? value : null;

  if (!options.length && !unknown) {
    return (
      <p className="text-faint text-xs leading-relaxed">
        Frames are drawn for circle and portrait photos only. Switch the shape
        above to use one.
      </p>
    );
  }

  return (
    <fieldset>
      <legend className="text-muted text-xs tracking-wide uppercase">
        Frame
      </legend>

      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
        <Choice
          label="None"
          selected={!value}
          onChange={() => onChange("")}
          value=""
        />

        {unknown && (
          <Choice
            // Shown as stored, because that is the only honest label for
            // something we cannot draw.
            label={unknown}
            selected
            onChange={() => onChange(unknown)}
            value={unknown}
          />
        )}

        {options.map((f) => (
          <Choice
            key={f.key}
            label={f.label}
            selected={f.key === value}
            onChange={() => onChange(f.key)}
            value={f.key}
            preview={framePath(f.key)}
          />
        ))}
      </div>
    </fieldset>
  );
}

function Choice({
  label,
  value,
  selected,
  onChange,
  preview,
}: {
  label: string;
  value: string;
  selected: boolean;
  onChange: () => void;
  preview?: string;
}) {
  return (
    <label
      className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2 transition-colors ${
        selected
          ? "border-accent bg-accent/15"
          : "border-line hover:border-fg/30"
      }`}
    >
      <input
        type="radio"
        name="frame"
        value={value}
        checked={selected}
        onChange={onChange}
        className="sr-only"
      />
      <span className="flex aspect-square w-full items-center justify-center">
        {preview ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={preview}
            alt=""
            /* Thirty seven portrait frames is about 4MB. Most of the grid
               is below the fold, so only what somebody scrolls to is
               fetched. The one on a profile is not lazy: it is the
               picture at the top of the page. */
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="border-line-soft h-3/5 w-3/5 rounded-full border border-dashed" />
        )}
      </span>
      <span className="text-faint w-full truncate text-center text-[0.65rem]">
        {label}
      </span>
    </label>
  );
}
