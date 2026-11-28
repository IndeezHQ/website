import { KpiTile } from "../kpi-tile";

/**
 * Performance and release health.
 *
 * Sentry and the store APIs both need a server side token, so this pass is
 * links out and placeholders. The Sentry tile is a real link today, which is
 * most of its value: it saves someone finding the right project.
 */
export const metadata = { title: "Performance" };

const SENTRY = "https://indeez-on.sentry.io/projects/react-native/";

export default function PerformancePage() {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">Performance</h2>
      <p className="text-muted mt-2 text-sm">
        Crash health and what is live in the stores. Links out for now, pulled
        in once there is somewhere safe to keep the API tokens.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiTile
          icon="crashes"
          label="Crashes, last 24 hours"
          waitingOn="Open Sentry, react-native"
          href={SENTRY}
        />
        <KpiTile
          icon="version"
          label="Latest app version"
          waitingOn="Needs the EAS API"
        />
        <KpiTile
          icon="release"
          label="TestFlight and Play status"
          waitingOn="What is live, what is in review"
        />
      </div>
    </section>
  );
}
