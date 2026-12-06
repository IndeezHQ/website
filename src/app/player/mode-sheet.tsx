"use client";

import { useEffect, useRef } from "react";

import { PROFILE_TYPE_LABEL, type Identity } from "@/lib/identity";

/**
 * What is playing, and whose.
 *
 * Behind the mode pill, as the app has it: a sheet rather than two
 * rows of pills above the record. Which profile you are listening as
 * belongs here too, because it is the same question one level down.
 * Likes belong to the profile that made them, so a fan profile and the
 * label somebody runs have different libraries and different feeds.
 *
 * Both are links. Either one changes what the server fetches, so it is
 * a page load whichever way it is built, and a link is the honest
 * control for that.
 *
 * Missing, and not by oversight: Top Five and Playlist. The app has
 * them; no RPC for either came with the handover.
 */
export function ModeSheet({
  open,
  onClose,
  mode,
  identities,
  activeId,
}: {
  open: boolean;
  onClose: () => void;
  mode: "liked" | "discovery";
  identities: Identity[];
  activeId: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const href = (next: { mode?: string; profile?: string }) =>
    `/player?profile=${next.profile ?? activeId}&mode=${next.mode ?? mode}`;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="player-mode-title"
      className="bg-surface border-line text-fg w-full max-w-sm rounded-2xl border p-0 backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="player-mode-title"
            className="text-lg font-semibold tracking-tight"
          >
            What to play
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-faint hover:text-fg text-sm transition-colors"
          >
            Close
          </button>
        </div>

        <ul className="flex flex-col gap-1">
          {(
            [
              ["liked", "Liked Songs", "Everything you have saved."],
              [
                "discovery",
                "Discovery",
                "One at a time, and a verdict on each.",
              ],
            ] as const
          ).map(([key, label, note]) => (
            <li key={key}>
              <Choice on={key === mode} href={href({ mode: key })}>
                <span className="font-medium">{label}</span>
                <span className="text-muted block text-xs">{note}</span>
              </Choice>
            </li>
          ))}
        </ul>

        {identities.length > 1 && (
          <div>
            <p className="text-faint text-xs tracking-wide uppercase">
              Listening as
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {identities.map((identity) => (
                <li key={identity.profileId}>
                  <Choice
                    on={identity.profileId === activeId}
                    href={href({ profile: identity.profileId })}
                  >
                    <span className="font-medium">{identity.displayName}</span>
                    <span className="text-muted block text-xs">
                      {PROFILE_TYPE_LABEL[identity.type] ?? identity.type}
                    </span>
                  </Choice>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </dialog>
  );
}

/**
 * A link, not a button. Changing either the mode or the profile
 * changes what the server fetches, so it is a page load whichever way
 * it is built and a link is the honest control for that. It also makes
 * each one an address you can come back to.
 */
function Choice({
  on,
  href,
  children,
}: {
  on: boolean;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      aria-current={on ? "page" : undefined}
      className={`block w-full rounded-xl border px-4 py-3 text-left transition-colors ${
        on
          ? "border-accent bg-accent/15"
          : "hover:border-line border-transparent"
      }`}
    >
      {children}
    </a>
  );
}
