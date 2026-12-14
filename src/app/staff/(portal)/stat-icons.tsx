import type { SVGProps } from "react";

/**
 * One icon per dashboard tile.
 *
 * Drawn rather than pulled from an icon set, in the same language as
 * `src/components/scene-icons.tsx`: heavy strokes, blunt shapes, nothing
 * dainty. A tile that is a number and two lines of grey text reads as empty
 * whatever the number says, and a mark at the top gives the eye something to
 * land on and makes the row scannable.
 *
 * 24x24, `currentColor`, so a tile can colour it however it likes.
 */
export type StatIconName =
  | "users"
  | "accounts"
  | "songs"
  | "plays"
  | "shares"
  | "crashes"
  | "version"
  | "release"
  | "chart";

const paths: Record<StatIconName, React.ReactNode> = {
  // A crowd.
  users: (
    <>
      <circle cx="9" cy="8" r="3.4" />
      <path d="M2.5 20.5v-1.2a6.5 6.5 0 0 1 13 0v1.2" />
      <path d="M16.2 4.6a3.4 3.4 0 0 1 0 6.8" />
      <path d="M18 13.6a5.5 5.5 0 0 1 3.5 5.1v1.8" />
    </>
  ),
  // One person, newly arrived.
  accounts: (
    <>
      <circle cx="10" cy="8" r="3.6" />
      <path d="M3.5 20.5v-1.3a6.5 6.5 0 0 1 13 0v1.3" />
      <path d="M19 6v6" />
      <path d="M16 9h6" />
    </>
  ),
  // A record going up.
  songs: (
    <>
      <circle cx="12" cy="15" r="6.2" />
      <circle cx="12" cy="15" r="1.6" />
      <path d="M12 8.8V2" />
      <path d="M8.8 5.2 12 2l3.2 3.2" />
    </>
  ),
  // Play.
  plays: (
    <>
      <circle cx="12" cy="12" r="9.2" />
      <path d="M10 8.2 16 12l-6 3.8Z" />
    </>
  ),
  // Three points, joined.
  shares: (
    <>
      <circle cx="18" cy="5.5" r="2.8" />
      <circle cx="6" cy="12" r="2.8" />
      <circle cx="18" cy="18.5" r="2.8" />
      <path d="M8.5 10.7 15.5 7" />
      <path d="M8.5 13.3 15.5 17.2" />
    </>
  ),
  // Something has gone wrong.
  crashes: (
    <>
      <path d="M12 2.8 22 20H2Z" />
      <path d="M12 9.5v5" />
      <path d="M12 17.4h.01" />
    </>
  ),
  // A build, tagged.
  // Bars on a baseline. The set is otherwise all nouns from the app;
  // this is the one that just means "numbers".
  chart: (
    <>
      <path d="M3.5 20.5h17" />
      <path d="M7 20.5V12" />
      <path d="M12 20.5V5.5" />
      <path d="M17 20.5V9" />
    </>
  ),
  version: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <path d="M10 5.5h4" />
      <path d="M9 13.5l2 2 4-4.5" />
    </>
  ),
  // On its way to the stores.
  release: (
    <>
      <path d="M12 2.5c3.2 2.6 4.8 6 4.8 9.6L12 17 7.2 12.1c0-3.6 1.6-7 4.8-9.6Z" />
      <circle cx="12" cy="10.2" r="2" />
      <path d="M9 18.5 7 22" />
      <path d="M15 18.5 17 22" />
    </>
  ),
};

export function StatIcon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: StatIconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
