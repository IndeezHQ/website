import { Discovery } from "./discovery";
import { LibrarySwitcher } from "./library-switcher";
import { ModeSwitch } from "./mode-switch";
import { Player } from "./player";

import { getDiscoveryFeed } from "@/lib/discovery";
import { getMyIdentities } from "@/lib/identities";
import { isPersonal } from "@/lib/identity";
import { getLibrary } from "@/lib/library";

/**
 * The player.
 *
 * Two questions before anything plays: whose music, and which of it.
 *
 * Whose is a real question rather than a setting, because likes belong
 * to the profile that made them: somebody's fan profile and the label
 * they run have different libraries and different discovery feeds. It
 * opens on you, like the dashboard.
 *
 * Which of it is Liked Songs or Discovery. Both are the same player
 * with a different queue, so the skins, the background and the audio
 * are identical and only what feeds it changes.
 *
 * The queue lives in the browser. The app's does too, and nothing
 * records a now playing track, so this cannot pick up where a phone
 * left off. Said on the page rather than left to be discovered.
 */
export default async function PlayerPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string; mode?: string }>;
}) {
  const asked = await searchParams;
  const identities = await getMyIdentities();

  const active =
    identities.find((i) => i.profileId === asked.profile) ??
    identities.find((i) => isPersonal(i.type)) ??
    identities[0];

  if (!active) {
    return (
      <p className="text-muted text-sm leading-relaxed">
        No profile to play from yet. Profiles are created in the Indeez app.
      </p>
    );
  }

  const mode = asked.mode === "discovery" ? "discovery" : "liked";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModeSwitch mode={mode} profileId={active.profileId} />
        <LibrarySwitcher identities={identities} activeId={active.profileId} />
      </div>

      {mode === "discovery" ? (
        <DiscoveryMode profileId={active.profileId} />
      ) : (
        <LikedMode profileId={active.profileId} name={active.displayName} />
      )}

      <p className="text-faint text-xs leading-relaxed">
        The queue lives in this tab. Nothing records what the app is playing, so
        this will not pick up where your phone left off.
      </p>
    </div>
  );
}

async function LikedMode({
  profileId,
  name,
}: {
  profileId: string;
  name: string;
}) {
  const tracks = await getLibrary(profileId);

  return (
    <>
      <p className="text-muted text-sm">
        {tracks.length
          ? `${tracks.length} saved by ${name}`
          : `Nothing saved by ${name} yet`}
      </p>
      <Player key={profileId} tracks={tracks} profileId={profileId} />
    </>
  );
}

async function DiscoveryMode({ profileId }: { profileId: string }) {
  /*
   * The first batch is fetched here so the deck is painted on arrival
   * rather than after a round trip from the browser. Refills happen
   * client side, because only the browser knows how far through you
   * are.
   */
  const first = await getDiscoveryFeed(profileId);

  return <Discovery key={profileId} profileId={profileId} first={first} />;
}
