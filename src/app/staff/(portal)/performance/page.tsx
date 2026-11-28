import { KpiTile } from "../kpi-tile";

import { CONSOLES, getAppleStatus } from "@/lib/store-status";

/**
 * Performance and release health.
 *
 * The App Store half is real: Apple's lookup endpoint needs no credentials,
 * so this page knows what is publicly on sale and will say so the moment it
 * is. Everything else here needs a token nobody has put anywhere yet, and
 * each tile names which one rather than saying "coming soon", so the next
 * person knows what unblocks it.
 */
export const metadata = { title: "Performance" };

export default async function PerformancePage() {
  const apple = await getAppleStatus();

  const appleValue = !apple
    ? undefined
    : apple.released
      ? (apple.version ?? "Live")
      : "Not released";

  const appleNote = !apple
    ? "Could not reach the App Store"
    : apple.released && apple.releasedAt
      ? `On sale since ${new Date(apple.releasedAt).toLocaleDateString(
          "en-GB",
          { day: "numeric", month: "short", year: "numeric" }
        )}`
      : apple.released
        ? "On sale"
        : "Not on sale yet. This fills in on release";

  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">Performance</h2>
      <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">
        What is live, and what is going wrong. The App Store figure is read from
        Apple directly. The rest each need an API token, named on the tile.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiTile
          icon="crashes"
          label="Crashes, last 24 hours"
          waitingOn="Needs a Sentry auth token. Opens Sentry for now"
          href={CONSOLES.sentry}
        />
        <KpiTile
          icon="version"
          label="On the App Store"
          value={appleValue}
          waitingOn={appleNote}
          href={CONSOLES.appStore}
        />
        <KpiTile
          icon="release"
          label="On Google Play"
          waitingOn="Needs a Play API service account. Opens the console"
          href={CONSOLES.play}
        />
      </div>

      <p className="text-faint mt-6 max-w-2xl text-xs leading-relaxed">
        Apple&apos;s lookup only sees what the public sees, so a build in review
        or on TestFlight will not show here. That needs an App Store Connect
        key.
      </p>
    </section>
  );
}
