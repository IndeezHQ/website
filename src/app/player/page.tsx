import { Discovery } from "./discovery";
import { Player } from "./player";

import { getDiscoveryFeed } from "@/lib/discovery";
import { getMyIdentities } from "@/lib/identities";
import type { Identity } from "@/lib/identity";
import { isPersonal } from "@/lib/identity";
import { getLibrary } from "@/lib/library";

/**
 * The player.
 *
 * Nothing on the page but the record. Which mode, whose library, which
 * skin and which video all live behind the two buttons at the top,
 * because the app puts them there and because fourteen pills above the
 * artwork is a settings screen with a player at the bottom of it.
 *
 * Whose is a real question rather than a setting: likes belong to the
 * profile that made them, so somebody's fan profile and the label they
 * run have different libraries and different discovery feeds. It opens
 * on you, like the dashboard.
 *
 * The queue lives in the browser. The app's does too, and nothing
 * records a now playing track, so this cannot pick up where a phone
 * left off.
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

  /* The controls take the profile's own accent, as the app does, so
     the player belongs to whoever is listening. */
  const accent = active.theme.colors.accent;

  return asked.mode === "discovery" ? (
    <DiscoveryMode active={active} accent={accent} identities={identities} />
  ) : (
    <LikedMode active={active} accent={accent} identities={identities} />
  );
}

async function LikedMode({
  active,
  accent,
  identities,
}: {
  active: Identity;
  accent: string;
  identities: Identity[];
}) {
  const tracks = await getLibrary(active.profileId);

  return (
    <Player
      key={active.profileId}
      tracks={tracks}
      profileId={active.profileId}
      accent={accent}
      identities={identities}
    />
  );
}

async function DiscoveryMode({
  active,
  accent,
  identities,
}: {
  active: Identity;
  accent: string;
  identities: Identity[];
}) {
  /*
   * The first batch is fetched here so the deck is painted on arrival
   * rather than after a round trip from the browser. Refills happen
   * client side, because only the browser knows how far through you
   * are.
   */
  const first = await getDiscoveryFeed(active.profileId);

  return (
    <Discovery
      key={active.profileId}
      profileId={active.profileId}
      first={first}
      accent={accent}
      identities={identities}
    />
  );
}
