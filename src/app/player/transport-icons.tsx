import type { SVGProps } from "react";

/**
 * Play, pause, previous, next.
 *
 * Drawn rather than typed. The Unicode transport characters (⏮ ⏯ ⏭) are
 * in the emoji block: most browsers render them from the colour emoji
 * font, so a monochrome bar ends up with three blue lozenges in it and
 * no amount of CSS colour will touch them.
 *
 * Filled, unlike the stat icons, because a transport control is a solid
 * shape everywhere a person has ever seen one.
 */
export type TransportName = "play" | "pause" | "previous" | "next";

const shapes: Record<TransportName, React.ReactNode> = {
  play: <path d="M8 5.2v13.6L19 12z" />,
  pause: (
    <>
      <rect x="7" y="5.2" width="3.6" height="13.6" rx="1" />
      <rect x="13.4" y="5.2" width="3.6" height="13.6" rx="1" />
    </>
  ),
  previous: (
    <>
      <rect x="5" y="5.6" width="2.6" height="12.8" rx="1" />
      <path d="M19 5.6v12.8L9.2 12z" />
    </>
  ),
  next: (
    <>
      <path d="M5 5.6v12.8L14.8 12z" />
      <rect x="16.4" y="5.6" width="2.6" height="12.8" rx="1" />
    </>
  ),
};

export function Transport({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: TransportName }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      {shapes[name]}
    </svg>
  );
}
