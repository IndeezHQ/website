"use client";

import { useState } from "react";

import { FontPicker } from "./font-picker";
import { FramePicker } from "./frame-picker";

import { frame } from "@/lib/frames";
import { PATTERN_CHOICES } from "@/lib/pattern-keys";
import type { Font } from "@/lib/font";
import { type Theme } from "@/lib/theme";

/**
 * The look: colours, font, background pattern, photo shape.
 *
 * Everything here already exists in the app and syncs both ways, so this
 * is not a web feature so much as the same controls on a keyboard.
 *
 * It previews live. A colour picker with no preview is a guess, and the
 * whole point of these settings is how they sit together.
 *
 * Fonts the licences do not let us serve are listed but marked, rather
 * than hidden. Hiding them would make a profile that uses one look like
 * it has no font at all, with nothing to explain why.
 */

const field =
  "border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm outline-none";
const label = "text-muted block text-xs tracking-wide uppercase";

const SHAPES = [
  { key: "circle", label: "Circle" },
  { key: "square", label: "Square" },
  { key: "portrait", label: "Portrait" },
  { key: "star", label: "Star" },
];

export function ThemeFields({ theme, fonts }: { theme: Theme; fonts: Font[] }) {
  const [text, setText] = useState(theme.colors.text);
  const [accent, setAccent] = useState(theme.colors.accent);
  const [background, setBackground] = useState(theme.colors.background);
  const [font, setFont] = useState(theme.font ?? "");
  const [pattern, setPattern] = useState(theme.overlay?.pattern ?? "");
  const [patternColor, setPatternColor] = useState(
    theme.overlay?.color ?? theme.colors.accent
  );
  const [scale, setScale] = useState(theme.overlay?.scale ?? 160);
  const [opacity, setOpacity] = useState(theme.overlay?.opacity ?? 0.3);
  const [shape, setShape] = useState<string>(theme.photo.shape);
  const [frameKey, setFrameKey] = useState(theme.photo.frame ?? "");

  /*
   * A frame is cut for one shape and would draw nothing over another, so
   * changing the shape drops it. Only a frame we recognise, though: an
   * unknown key came from a newer app build and we have no idea what
   * shape it belongs to, so it is left alone rather than guessed at.
   */
  function changeShape(next: string) {
    setShape(next);
    const current = frame(frameKey);
    if (current && current.shape !== next) setFrameKey("");
  }

  return (
    <fieldset className="border-line-soft mt-2 flex flex-col gap-4 rounded-2xl border p-5">
      <legend className="text-muted px-2 text-xs tracking-wide uppercase">
        How it looks
      </legend>

      <div
        className="rounded-xl border border-white/10 p-5 text-center"
        style={{ backgroundColor: background }}
      >
        <p
          className="text-xl font-black"
          style={{
            color: text,
            fontFamily: font ? `"${font}", sans-serif` : undefined,
          }}
        >
          Your name here
        </p>
        <p
          className="mt-1 text-xs tracking-[1.5px] uppercase"
          style={{ color: accent }}
        >
          And the accent
        </p>
        <p className="mt-3 text-[0.65rem] opacity-50" style={{ color: text }}>
          The pattern is not previewed here. Save and look at your profile.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Colour
          name="color_text"
          caption="Text"
          value={text}
          onChange={setText}
        />
        <Colour
          name="color_accent"
          caption="Accent"
          value={accent}
          onChange={setAccent}
        />
        <Colour
          name="color_background"
          caption="Background"
          value={background}
          onChange={setBackground}
        />
      </div>

      <FontPicker fonts={fonts} value={font} onChange={setFont} />
      <p className="text-faint -mt-2 text-xs leading-relaxed">
        Four faces in the app cannot be served here: Retrohouse, BlackDahlia,
        Bocklin and 28DaysLater are all rights reserved with no web licence.
        Pick one of those in the app and your profile shows the default here.
      </p>

      <label className={label}>
        Photo shape
        <select
          name="shape"
          value={shape}
          onChange={(e) => changeShape(e.target.value)}
          className={`${field} normal-case`}
        >
          {SHAPES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </label>

      <label className={label}>
        Background pattern
        <select
          name="pattern"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          className={`${field} normal-case`}
        >
          <option value="">None</option>
          {PATTERN_CHOICES.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      {pattern && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Colour
            name="pattern_color"
            caption="Pattern colour"
            value={patternColor}
            onChange={setPatternColor}
          />
          <label className={label}>
            Size
            <input
              name="pattern_scale"
              type="range"
              min={20}
              max={400}
              step={4}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="mt-3 w-full"
            />
            <span className="text-faint text-xs normal-case">{scale}px</span>
          </label>
          <label className={label}>
            Strength
            <input
              name="pattern_opacity"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="mt-3 w-full"
            />
            <span className="text-faint text-xs normal-case">
              {Math.round(opacity * 100)}%
            </span>
          </label>
        </div>
      )}

      <FramePicker shape={shape} value={frameKey} onChange={setFrameKey} />
    </fieldset>
  );
}

function Colour({
  name,
  caption,
  value,
  onChange,
}: {
  name: string;
  caption: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className={label}>
      {caption}
      <span className="mt-1.5 flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="border-line h-10 w-12 shrink-0 cursor-pointer rounded-lg border bg-transparent"
          aria-label={caption}
        />
        {/* The hex stays typeable: picking #07070A out of a colour wheel
            is not realistic, and people paste brand colours. */}
        <input
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className="border-line bg-surface focus:border-fg/40 text-fg min-w-0 flex-1 rounded-xl border px-3 py-2.5 font-mono text-xs normal-case outline-none"
        />
      </span>
    </label>
  );
}
