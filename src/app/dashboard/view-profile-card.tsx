"use client";

import Link from "next/link";
import { useState } from "react";

import { ProfileSwitcher } from "./profile-switcher";

import { StatIcon } from "../staff/(portal)/stat-icons";

import type { Identity } from "@/lib/identity";

/**
 * The "view your profile" door, with a way to pick which profile.
 *
 * It is a card like the other three until somebody has more than one
 * identity, at which point the choice has to live somewhere. Here, next
 * to the thing the choice is about, rather than as a list further down
 * the page that pushes everything else below the fold.
 */
export function ViewProfileCard({
  you,
  identities,
}: {
  you: Identity | undefined;
  identities: Identity[];
}) {
  const [open, setOpen] = useState(false);
  const many = identities.length > 1;

  return (
    <div className="border-line bg-surface/70 flex items-start gap-3 rounded-2xl border p-5">
      <StatIcon name="users" className="text-accent h-5 w-5 shrink-0" />

      <div className="min-w-0 flex-1">
        <p className="font-medium">View your profile</p>
        <p className="text-muted mt-1 text-sm leading-relaxed">
          {you?.handle
            ? `How you look to everyone else, at @${you.handle}.`
            : "How you look to everyone else."}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {you?.handle && (
            <Link
              href={`/@${you.handle}`}
              className="border-line hover:border-fg/30 rounded-full border px-4 py-1.5 text-xs transition-colors"
            >
              View
            </Link>
          )}
          {many ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="border-line hover:border-fg/30 rounded-full border px-4 py-1.5 text-xs transition-colors"
            >
              Switch profile
              <span className="text-faint ml-1.5">{identities.length}</span>
            </button>
          ) : (
            /* The switcher is where "create a page" lives, and it only
               appears once there is something to switch between. Someone
               with just their fan profile needs a way in too. */
            <Link
              href="/dashboard/new"
              className="border-line hover:border-fg/30 rounded-full border px-4 py-1.5 text-xs transition-colors"
            >
              Create a page
            </Link>
          )}
        </div>
      </div>

      <ProfileSwitcher
        identities={identities}
        open={open}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
