import "server-only";

import { appLinks, stores } from "./site";

/**
 * What the stores are publicly showing.
 *
 * Apple runs a lookup endpoint that needs no credentials at all, so this
 * tile can be real today and will fill itself in the moment somebody
 * presses Release. Until then "not released" is a true statement about the
 * App Store rather than a confession that we have not built something.
 *
 * It only ever sees what the public sees, which is the limitation worth
 * knowing: a build sitting in review, or on TestFlight, is invisible here.
 * That needs an App Store Connect key, which is a different job.
 *
 * Google has no equivalent. The only way in is a Play Developer API service
 * account, so the Android half stays blank until there is one.
 */

const APPLE_ID = stores.ios.match(/id(\d+)/)?.[1] ?? "";

export type StoreStatus = {
  released: boolean;
  version: string | null;
  releasedAt: string | null;
};

/** An hour. A release is not something that needs spotting within seconds. */
const REVALIDATE_SECONDS = 3600;

export async function getAppleStatus(): Promise<StoreStatus | null> {
  if (!APPLE_ID) return null;

  try {
    const res = await fetch(
      `https://itunes.apple.com/lookup?id=${APPLE_ID}&country=gb`,
      { next: { revalidate: REVALIDATE_SECONDS } }
    );
    if (!res.ok) return null;

    const data = (await res.json()) as {
      resultCount?: number;
      results?: { version?: string; currentVersionReleaseDate?: string }[];
    };

    const app = data.results?.[0];
    // Zero results means not on sale yet, which is an answer, not a failure.
    if (!data.resultCount || !app) {
      return { released: false, version: null, releasedAt: null };
    }

    return {
      released: true,
      version: app.version ?? null,
      releasedAt: app.currentVersionReleaseDate ?? null,
    };
  } catch {
    // The tile says nothing rather than something wrong.
    return null;
  }
}

/** Where to look when the answer is not here. */
export const CONSOLES = {
  sentry: "https://indeez-on.sentry.io/projects/react-native/",
  appStore: `https://appstoreconnect.apple.com/apps/${APPLE_ID}/distribution`,
  play: `https://play.google.com/console/u/0/developers/app/${appLinks.androidPackage}`,
} as const;
