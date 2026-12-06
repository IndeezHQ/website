import { LibrarySwitcher } from "./library-switcher";
import { Player } from "./player";

import { getMyIdentities } from "@/lib/identities";
import { isPersonal } from "@/lib/identity";
import { getLibrary } from "@/lib/library";

/**
 * Your saved songs, playable.
 *
 * Which library is a real question rather than a setting: likes belong to
 * the profile that made them, so somebody's fan profile and the label
 * they run have different ones. It opens on you, like the dashboard, and
 * the switcher is a link rather than client state so the server does the
 * fetching either way.
 *
 * The queue is the list, in order, and it lives in the browser. The app
 * keeps its queue client side too and nothing records a now-playing
 * track, so this cannot pick up where the phone left off. Said plainly
 * on the page, because somebody will reasonably expect otherwise.
 */
export default async function PlayerPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  const asked = (await searchParams).profile;
  const identities = await getMyIdentities();

  const active =
    identities.find((i) => i.profileId === asked) ??
    identities.find((i) => isPersonal(i.type)) ??
    identities[0];

  if (!active) {
    return (
      <p className="text-muted text-sm leading-relaxed">
        No profile to play from yet. Profiles are created in the Indeez app.
      </p>
    );
  }

  const tracks = await getLibrary(active.profileId);

  return (
    /* Room at the bottom for the now-playing bar, which is fixed to
       the window and would otherwise sit over the last few rows. */
    <div className="flex flex-col gap-6 pb-36">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-muted text-sm">
          {tracks.length
            ? `${tracks.length} saved by ${active.displayName}`
            : `Nothing saved by ${active.displayName} yet`}
        </p>
        <LibrarySwitcher identities={identities} activeId={active.profileId} />
      </div>

      <Player key={active.profileId} tracks={tracks} />

      <p className="text-faint text-xs leading-relaxed">
        The queue lives in this tab. Nothing records what the app is playing, so
        this will not pick up where your phone left off.
      </p>
    </div>
  );
}
