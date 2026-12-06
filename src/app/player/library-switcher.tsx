import Link from "next/link";

import { PROFILE_TYPE_LABEL } from "@/lib/identity";
import type { Identity } from "@/lib/identity";

/**
 * Whose saved songs to play.
 *
 * Links rather than a select, because changing it is a page load either
 * way and a link is the honest control for that. Hidden entirely for the
 * common case of one profile, where it would be a row of one.
 */
export function LibrarySwitcher({
  identities,
  activeId,
}: {
  identities: Identity[];
  activeId: string;
}) {
  if (identities.length < 2) return null;

  return (
    <nav className="flex flex-wrap gap-2" aria-label="Whose library">
      {identities.map((identity) => {
        const active = identity.profileId === activeId;
        return (
          <Link
            key={identity.profileId}
            href={`/player?profile=${identity.profileId}`}
            aria-current={active ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              active
                ? "border-accent bg-accent/15 text-fg"
                : "border-line text-muted hover:border-fg/30"
            }`}
          >
            {identity.displayName}
            <span className="text-faint ml-1.5">
              {PROFILE_TYPE_LABEL[identity.type] ?? identity.type}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
