"use client";

import { HOSTED_FONTS } from "@/lib/theme";

/**
 * Pick a font by looking at it.
 *
 * A native select cannot do this. `font-family` on an `<option>` is
 * ignored outright by Safari and inconsistent elsewhere, so a dropdown of
 * thirteen display faces reads as thirteen identical grey words, which is
 * no way to choose a typeface.
 *
 * So: radio inputs with the input itself hidden and the label as the
 * target. Still a form control, still keyboard and screen reader
 * navigable, still submits `font` the way the select did.
 *
 * Every face on this page loads at once, which is about 1.5MB. That is
 * the cost of showing somebody what they are picking, it only happens on
 * an editor page behind a login, and `font-display: swap` means the names
 * are readable in the system face while they arrive.
 */
export function FontPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const options = [
    { key: "", label: "System default" },
    ...Object.keys(HOSTED_FONTS).map((key) => ({ key, label: key })),
  ];

  return (
    <fieldset>
      <legend className="text-muted text-xs tracking-wide uppercase">
        Font
      </legend>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map(({ key, label }) => {
          const selected = key === value;
          return (
            <label
              key={key || "system"}
              className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-4 text-center transition-colors ${
                selected
                  ? "border-accent bg-accent/15"
                  : "border-line hover:border-fg/30"
              }`}
            >
              <input
                type="radio"
                name="font"
                value={key}
                checked={selected}
                onChange={() => onChange(key)}
                className="sr-only"
              />
              {/*
                The face's own name, set in the face. It says which one it
                is and what it looks like in the same breath, which two
                lines of grey text cannot.
              */}
              <span
                className="text-fg truncate text-lg"
                style={{
                  fontFamily: key ? `"${key}", sans-serif` : undefined,
                }}
                // A display face can be wildly unlike its name's shape, so
                // the plain name stays available to anyone not looking.
                title={label}
              >
                {label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
