import Link from "next/link";

import { HubTile } from "./hub-tile";

import { getMyIdentities } from "@/lib/identities";
import {
  canEdit,
  isPersonal,
  PROFILE_TYPE_LABEL,
  type Identity,
} from "@/lib/identity";
import { site } from "@/lib/site";

/**
 * Where signing in lands you.
 *
 * Opens on you. Everyone gets a fan profile when they sign up, and it is
 * the only kind that can never hold team members, so it is not a label but
 * the structural difference between a person and a thing they run. That
 * makes "your profile" unambiguous, which it was not when this page tried
 * to work it out from roles.
 *
 * Pages, the artist, label, venue and record store accounts somebody
 * builds afterwards, sit below with their own handles.
 */
export const metadata = { title: "Your dashboard" };

export default async function DashboardPage() {
  const identities = await getMyIdentities();

  const you = identities.find((i) => isPersonal(i.type));
  const pages = identities.filter((i) => !isPersonal(i.type));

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
            href={you ? `/dashboard/${you.profileId}` : undefined}
          />
          <HubTile
            icon="users"
            label="View your profile"
            description={
              you?.handle
                ? `How you look to everyone else, at @${you.handle}.`
                : "How you look to everyone else."
            }
            href={you?.handle ? `/@${you.handle}` : undefined}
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

      {you && (
        <section>
          <h2 className="text-xl font-semibold tracking-tight">You</h2>
          <ul className="mt-5">
            <ProfileRow identity={you} />
          </ul>
        </section>
      )}

      <section>
        <h2 className="text-xl font-semibold tracking-tight">Your pages</h2>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          An artist, a label, a venue or a record store. Each one has its own
          handle and its own page.
        </p>

        {pages.length === 0 ? (
          <div className="border-line-soft bg-surface/40 mt-5 rounded-2xl border p-8 text-center">
            <p className="font-medium">No pages yet</p>
            <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
              Pages are created in the {site.name} app. Make one there and it
              turns up here, editable from a keyboard.
            </p>
          </div>
        ) : (
          <ul className="mt-5 flex flex-col gap-3">
            {pages.map((identity) => (
              <ProfileRow key={identity.profileId} identity={identity} />
            ))}
          </ul>
        )}
      </section>

      {!you && identities.length === 0 && (
        <p className="text-faint text-sm leading-relaxed">
          Nothing here yet. Profiles are created in the {site.name} app.
        </p>
      )}
    </div>
  );
}

function ProfileRow({ identity }: { identity: Identity }) {
  return (
    <li className="border-line-soft bg-surface/40 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4">
      <div className="min-w-0">
        <p className="font-medium">
          {identity.displayName || "Untitled profile"}
        </p>
        <p className="text-faint mt-1 text-xs">
          {[
            PROFILE_TYPE_LABEL[identity.type] ?? identity.type,
            identity.handle ? `@${identity.handle}` : "No handle yet",
            // Only meaningful on a page: your own profile is always yours.
            isPersonal(identity.type) ? null : identity.myRole,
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
            href={`/dashboard/${identity.profileId}`}
            className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors"
          >
            Edit
          </Link>
        ) : (
          /* update_profile would refuse them anyway. Saying so beats a
             form that fails on submit. */
          <span className="text-faint px-4 py-2 text-xs">View only</span>
        )}
      </div>
    </li>
  );
}
