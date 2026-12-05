import Link from "next/link";

import { HubTile } from "./hub-tile";

import { getMyIdentities } from "@/lib/identities";
import { canEdit, PROFILE_TYPE_LABEL } from "@/lib/identity";

/**
 * The hub.
 *
 * Where signing in lands you. Two halves: the things you can do, and the
 * profiles you can do them to.
 *
 * It does not try to pick out "your" profile from the rest. It cannot:
 * get_my_identities returns 'owner' for anything whose user_id is yours,
 * which is both your personal profile and any page you created, so there
 * is no honest way to tell them apart from here. Showing them all,
 * labelled, beats guessing and getting it wrong for the people who run a
 * label.
 */
export const metadata = { title: "Your account" };

export default async function AccountPage() {
  const identities = await getMyIdentities();
  const first = identities.find(canEdit) ?? identities[0];

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h2 className="text-xl font-semibold tracking-tight">
          What you can do
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <HubTile
            icon="accounts"
            label="Edit your profile"
            description="Name, handle, bio and the rest. Changes show in the app straight away."
            href={first ? `/account/${first.profileId}` : undefined}
          />
          <HubTile
            icon="users"
            label="View your profile"
            description={
              first?.handle
                ? `How you look to everyone else, at @${first.handle}.`
                : "How you look to everyone else."
            }
            href={first?.handle ? `/@${first.handle}` : undefined}
          />
          <HubTile
            icon="release"
            label="The Zine"
            description="Independent music writing, from the publications worth reading."
            href="/zine"
          />
          <HubTile
            icon="plays"
            label="Player"
            description="Listen on the web, with everything you have saved in the app."
            soon
          />
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold tracking-tight">Your profiles</h2>

        {identities.length === 0 ? (
          <div className="border-line-soft bg-surface/40 mt-5 rounded-2xl border p-8 text-center">
            <p className="font-medium">Nothing here yet</p>
            <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
              Profiles are created in the Indeez app. Once you have one it turns
              up here and you can edit it from a keyboard.
            </p>
          </div>
        ) : (
          <ul className="mt-5 flex flex-col gap-3">
            {identities.map((identity) => (
              <li
                key={identity.profileId}
                className="border-line-soft bg-surface/40 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4"
              >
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

                <div className="flex shrink-0 gap-2">
                  {identity.handle && (
                    <Link
                      href={`/@${identity.handle}`}
                      className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors"
                    >
                      View
                    </Link>
                  )}
                  {canEdit(identity) ? (
                    <Link
                      href={`/account/${identity.profileId}`}
                      className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors"
                    >
                      Edit
                    </Link>
                  ) : (
                    /* update_profile would refuse them anyway. Saying so
                       beats a form that fails on submit. */
                    <span className="text-faint px-4 py-2 text-xs">
                      View only
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
