"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { PROFILE_TYPE_LABEL, canEdit, type Identity } from "@/lib/identity";
import { site } from "@/lib/site";

/**
 * Everything you can act as, in a dialog rather than a list down the page.
 *
 * Somebody with a fan profile, a label, a venue, a shop and a band had
 * five cards stacked below the fold before they reached anything useful.
 * The dashboard should be the four things you can do; which profile you
 * are doing them to is a choice you make when you need it.
 *
 * A real `<dialog>`, so Escape closes it, focus is trapped and the
 * backdrop is the browser's. None of that is worth hand-rolling.
 */
export function ProfileSwitcher({
  identities,
  open,
  onClose,
}: {
  identities: Identity[];
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Clicking the backdrop is the dialog itself; a click inside lands
      // on a child, so comparing targets tells them apart.
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="bg-surface border-line text-fg w-full max-w-lg rounded-2xl border p-0 backdrop:bg-black/70"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Your profiles
            </h2>
            <p className="text-muted mt-1 text-sm">
              Pick one to look at or change.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-faint hover:text-fg text-sm transition-colors"
          >
            Close
          </button>
        </div>

        <ul className="mt-5 flex flex-col gap-2">
          {identities.map((identity) => (
            <li
              key={identity.profileId}
              className="border-line-soft flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {identity.displayName || "Untitled profile"}
                </p>
                <p className="text-faint mt-0.5 text-xs">
                  {[
                    PROFILE_TYPE_LABEL[identity.type] ?? identity.type,
                    identity.handle ? `@${identity.handle}` : "No handle yet",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              <div className="flex shrink-0 gap-2">
                {identity.handle && (
                  <Link
                    href={`/@${identity.handle}`}
                    className="border-line hover:border-fg/30 rounded-full border px-3 py-1.5 text-xs transition-colors"
                  >
                    View
                  </Link>
                )}
                {canEdit(identity) ? (
                  <Link
                    href={`/dashboard/${identity.profileId}`}
                    className="border-line hover:border-fg/30 rounded-full border px-3 py-1.5 text-xs transition-colors"
                  >
                    Edit
                  </Link>
                ) : (
                  <span className="text-faint px-3 py-1.5 text-xs">
                    View only
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>

        <div className="border-line-soft mt-5 border-t pt-4">
          <Link
            href="/dashboard/new"
            className="border-line hover:border-fg/30 block rounded-xl border border-dashed px-4 py-3 text-center text-sm transition-colors"
          >
            Create a page
          </Link>
          <p className="text-faint mt-2 text-xs leading-relaxed">
            An artist, a label, a venue or a record store. It gets its own
            handle and its own page on {site.name}.
          </p>
        </div>
      </div>
    </dialog>
  );
}
