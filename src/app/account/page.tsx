import Link from "next/link";

import { getMyIdentities } from "@/lib/identities";
import { canEdit, PROFILE_TYPE_LABEL } from "@/lib/identity";

/**
 * Everything you can act as.
 *
 * A list rather than a single "edit my profile", because most people here
 * are not one profile: run a label and you hold a role on that page as well
 * as having your own. The app has a switcher; this is the same idea with
 * room to breathe.
 */
export const metadata = { title: "Your profiles" };

export default async function AccountPage() {
  const identities = await getMyIdentities();

  if (identities.length === 0) {
    return (
      <div className="border-line-soft bg-surface/40 rounded-2xl border p-8 text-center">
        <p className="font-medium">Nothing to show yet</p>
        <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
          Profiles are created in the Indeez app. Once you have one, it will
          appear here and you can edit it from a keyboard.
        </p>
      </div>
    );
  }

  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">Your profiles</h2>
      <p className="text-muted mt-2 text-sm">
        Anything you change here shows in the app straight away. It is the same
        profile.
      </p>

      <ul className="mt-6 flex flex-col gap-3">
        {identities.map((identity) => {
          const editable = canEdit(identity);
          const body = (
            <>
              <div className="min-w-0">
                <p className="font-medium">
                  {identity.displayName || "Untitled profile"}
                </p>
                <p className="text-faint mt-1 text-xs">
                  {[
                    PROFILE_TYPE_LABEL[identity.type] ?? identity.type,
                    identity.handle ? `@${identity.handle}` : null,
                    identity.myRole,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span className="text-faint shrink-0 text-xs">
                {editable ? "Edit" : "View only"}
              </span>
            </>
          );

          const className =
            "border-line-soft bg-surface/40 flex items-center justify-between gap-4 rounded-2xl border p-4";

          return (
            <li key={identity.profileId}>
              {editable ? (
                <Link
                  href={`/account/${identity.profileId}`}
                  className={`${className} hover:border-fg/30 transition-colors`}
                >
                  {body}
                </Link>
              ) : (
                /* A role below editor can see the page but not change it,
                   which update_profile enforces anyway. Saying so here
                   beats a form that refuses on submit. */
                <div className={`${className} opacity-60`}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
