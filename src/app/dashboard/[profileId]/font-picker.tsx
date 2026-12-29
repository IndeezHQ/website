"use client";

import type { Font } from "@/lib/font";

/**
 * Pick a font by looking at it.
 *
 * A native select cannot do this. `font-family` on an `<option>` is
 * ignored outright by Safari and inconsistent elsewhere, so a dropdown
 * of fifty display faces reads as fifty identical grey words, which is
 * no way to choose a typeface.
 *
 * So: radio inputs with the input itself hidden and the label as the
 * target. Still a form control, still keyboard and screen reader
 * navigable, still submits `font` the way the select did.
 *
 * The list comes in as a prop rather than from a constant here. It is
 * read from the backend at request time, so a face added last week is
 * offered without this site shipping.
 *
 * Every face on this page loads at once, which is about 1.5MB. That is
 * the cost of showing somebody what they are picking, it only happens
 * on an editor page behind a login, and `font-display: swap` means the
 * names are readable in the system face while they arrive.
 */
export function FontPicker({
  fonts,
  value,
  onChange,
}: {
  fonts: Font[];
  value: string;
  onChange: (next: string) => void;
}) {
  /*
   * A face set in the app that this site has no file for. Kept and
   * shown as stored, because clearing somebody's choice because the
   * website is behind would be the worse failure.
   */
  const unknown = value && !fonts.some((f) => f.key === value) ? value : null;

  return (
    <fieldset>
      <legend className="text-muted text-xs tracking-wide uppercase">
        Font
      </legend>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Choice
          font={{ key: "", label: "System default" }}
          selected={!value}
          onChange={onChange}
        />

        {unknown && (
          <Choice
            font={{ key: unknown, label: unknown }}
            selected
            onChange={onChange}
            note="Set in the app"
          />
        )}

        {fonts.map((font) => (
          <Choice
            key={font.key}
            font={font}
            selected={font.key === value}
            onChange={onChange}
          />
        ))}
      </div>
    </fieldset>
  );
}

function Choice({
  font,
  selected,
  onChange,
  note,
}: {
  font: { key: string; label: string };
  selected: boolean;
  onChange: (next: string) => void;
  note?: string;
}) {
  return (
    <label
      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border px-3 py-4 text-center transition-colors ${
        selected
          ? "border-accent bg-accent/15"
          : "border-line hover:border-fg/30"
      }`}
    >
      <input
        type="radio"
        name="font"
        value={font.key}
        checked={selected}
        onChange={() => onChange(font.key)}
        className="sr-only"
      />
      {/*
        The face's own name, set in the face. It says which one it is
        and what it looks like in the same breath, which two lines of
        grey text cannot.
      */}
      <span
        className="text-fg w-full truncate text-lg"
        style={{
          fontFamily: font.key ? `"${font.key}", sans-serif` : undefined,
        }}
        // A display face can be wildly unlike its name's shape, so the
        // plain name stays available to anyone not looking.
        title={font.label}
      >
        {font.label}
      </span>
      {note && <span className="text-faint mt-1 text-[0.65rem]">{note}</span>}
    </label>
  );
}
