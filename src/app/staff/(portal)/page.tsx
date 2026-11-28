import { KpiTile } from "./kpi-tile";

/**
 * App stats.
 *
 * Placeholders in this pass. The tiles exist so the shape of the dashboard
 * is settled and each number can be wired as its RPC lands, rather than the
 * page being redesigned once real data arrives.
 */
export const metadata = { title: "App stats" };

export default function AppStatsPage() {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">App stats</h2>
      <p className="text-muted mt-2 text-sm">
        Waiting on the staff KPI RPCs. Each tile lights up on its own as the
        backend ships it.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiTile
          icon="users"
          label="Total users"
          waitingOn="Needs the KPI RPC"
        />
        <KpiTile
          icon="accounts"
          label="Accounts created"
          waitingOn="Today, 7 day, 30 day"
        />
        <KpiTile
          icon="songs"
          label="Songs uploaded"
          waitingOn="Needs the KPI RPC"
        />
        <KpiTile
          icon="plays"
          label="Plays"
          waitingOn="Tracked already, in play_events"
        />
        <KpiTile
          icon="shares"
          label="Shares"
          waitingOn="Not tracked yet. Needs instrumentation first"
        />
      </div>
    </section>
  );
}
