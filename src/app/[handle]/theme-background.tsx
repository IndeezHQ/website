import { PATTERN_VIEWBOX, patternPath } from "@/lib/patterns";
import type { Theme } from "@/lib/theme";

/**
 * The bottom two layers of a themed profile: the solid background, and the
 * pattern tiled over it.
 *
 * Fixed and behind everything, so the page scrolls over it rather than
 * dragging a very large repeated SVG up and down with the content.
 *
 * Only the one path this profile uses is serialised. The pattern file is
 * 392KB across eighteen tiles and there is no reason to send more than the
 * one being drawn.
 */
export function ThemeBackground({ theme }: { theme: Theme }) {
  const d = theme.overlay ? patternPath(theme.overlay.pattern) : null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10"
      style={{ backgroundColor: theme.colors.background }}
    >
      {theme.overlay && d && (
        <svg className="h-full w-full" aria-hidden>
          <defs>
            <pattern
              id="profile-overlay"
              patternUnits="userSpaceOnUse"
              width={theme.overlay.scale}
              height={theme.overlay.scale}
              viewBox={PATTERN_VIEWBOX}
            >
              <path
                d={d}
                fill={theme.overlay.color}
                fillOpacity={theme.overlay.opacity}
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#profile-overlay)" />
        </svg>
      )}
    </div>
  );
}
