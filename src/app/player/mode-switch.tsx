import Link from "next/link";

/**
 * Liked Songs or Discovery.
 *
 * Links rather than client state: which mode you are in decides what
 * the server fetches, so it is a page load either way and a link is the
 * honest control for that. It also means a mode is a URL you can come
 * back to.
 *
 * Two of the app's four are missing. Top Five and Playlist are listed
 * in the handover as modes but no RPC for either came with it, and the
 * `playlists` table is not readable by this build. They are not here
 * rather than here and broken.
 */
export function ModeSwitch({
  mode,
  profileId,
}: {
  mode: "liked" | "discovery";
  profileId: string;
}) {
  const modes = [
    { key: "liked", label: "Liked Songs" },
    { key: "discovery", label: "Discovery" },
  ] as const;

  return (
    <nav className="flex gap-2" aria-label="What to play">
      {modes.map((m) => {
        const on = m.key === mode;
        return (
          <Link
            key={m.key}
            href={`/player?profile=${profileId}&mode=${m.key}`}
            aria-current={on ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              on
                ? "border-accent bg-accent/15 text-fg"
                : "border-line text-muted hover:border-fg/30"
            }`}
          >
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}
