import { HubTile } from "./hub-tile";
import { ViewProfileCard } from "./view-profile-card";

import { getMyIdentities } from "@/lib/identities";
import { isPersonal } from "@/lib/identity";
import { getStaffSession } from "@/lib/staff";
import { site } from "@/lib/site";

/**
 * Where signing in lands you: the things you can do, and nothing else.
 *
 * It used to list every profile down the page, which for somebody with a
 * fan profile, a label, a venue, a shop and a band meant five cards
 * between them and anything useful. Which profile is a choice you make
 * when you need it, so it lives in the card the choice is about.
 *
 * Opens on you. Everyone gets a fan profile on signing up and it is the
 * only type that can never hold team members, so it is the structural
 * difference between a person and a thing they run, not a label.
 */
export const metadata = { title: "Your dashboard" };

export default async function DashboardPage() {
  const [identities, session] = await Promise.all([
    getMyIdentities(),
    // Staff see one more door. Checked in Postgres, as everywhere else:
    // hiding the card would not be security, and /staff gates itself.
    getStaffSession(),
  ]);

  const you = identities.find((i) => isPersonal(i.type));

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="text-xl font-semibold tracking-tight">
          What you can do
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <HubTile
            icon="accounts"
            label="Edit your profile"
            description="Name, handle, bio, colours and fonts. Changes show in the app straight away."
            href={you ? `/dashboard/${you.profileId}` : undefined}
          />

          <ViewProfileCard you={you} identities={identities} />

          <HubTile
            icon="release"
            label="The Zine"
            description="Independent music writing, from the publications worth reading."
            href="/zine"
          />

          <HubTile
            icon="plays"
            label="Player"
            description="Listen on the web to everything you have saved in the app."
            href="/player"
          />

          {/*
            Two doors, because they are two jobs. One tile called
            Staff put the numbers behind a tab nobody had reason to
            open, and before that the numbers were behind a tile
            called Newsroom, which was worse.
          */}
          {session?.isStaff && (
            <>
              <HubTile
                icon="songs"
                label="Newsroom"
                description="Curate the Zine feed, manage sources, write an Indeez original."
                href="/staff/newsroom"
              />

              <HubTile
                icon="chart"
                label="Stats"
                description="Users, plays, uploads, and how the release is doing."
                href="/staff/stats"
              />
            </>
          )}
        </div>
      </section>

      {identities.length === 0 && (
        <p className="text-faint text-sm leading-relaxed">
          Nothing here yet. Profiles are created in the {site.name} app.
        </p>
      )}
    </div>
  );
}
