import { Performance } from "./performance";

import { KpiTile } from "../kpi-tile";

import { formatCount, getAppStats, type Trend } from "@/lib/app-stats";

/**
 * Stats: how the app is doing.
 *
 * Two blocks on one page rather than two tabs. They are both numbers
 * about the app, there are nine tiles between them, and a tab you have
 * to remember exists is a worse place to keep three of them than a
 * scroll.
 *
 * Every number in the first block is real. `app_stats()` has carried
 * them since it shipped, so the tiles that once said "needs the KPI
 * RPC" were describing a problem that had already been solved. The
 * second block is mostly waiting on tokens, and each tile names which.
 */
export const metadata = { title: "Stats" };

/** "412 in the last 7 days", or nothing when a period was quiet. */
function since(t: Trend): string | undefined {
  if (t.last7d > 0) return `${formatCount(t.last7d)} in the last 7 days`;
  if (t.last30d > 0) return `${formatCount(t.last30d)} in the last 30 days`;
  return undefined;
}

export default async function StatsPage() {
  const stats = await getAppStats();

  if (!stats) {
    return (
      <section>
        <h2 className="text-xl font-semibold tracking-tight">App stats</h2>
        <div className="border-line bg-surface/70 mt-6 rounded-2xl border p-8 text-center">
          <p className="font-medium">Could not read the numbers</p>
          <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
            app_stats did not answer. Worth a look at the server logs.
          </p>
        </div>

        <div className="mt-10">
          <Performance />
        </div>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">App stats</h2>
      <p className="text-muted mt-2 text-sm">
        Counted live, every time this page is opened.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiTile
          icon="users"
          label="Total users"
          value={formatCount(stats.users.total)}
          waitingOn={since(stats.users)}
        />
        <KpiTile
          icon="accounts"
          label="Accounts this month"
          value={formatCount(stats.users.last30d)}
          waitingOn={`${formatCount(stats.users.last7d)} in the last 7 days`}
        />
        <KpiTile
          icon="songs"
          label="Songs uploaded"
          value={formatCount(stats.songs.total)}
          waitingOn={since(stats.songs)}
        />
        <KpiTile
          icon="plays"
          label="Plays"
          value={formatCount(stats.plays.total)}
          waitingOn={since(stats.plays)}
        />
        <KpiTile
          icon="shares"
          label="Shares"
          value={formatCount(stats.shares.total)}
          /* A true zero, not a missing number, and worth distinguishing. */
          waitingOn={
            stats.shares.total === 0
              ? "Zero so far. The app has to call record_share"
              : since(stats.shares)
          }
        />
        <KpiTile
          icon="release"
          label="Zine articles live"
          value={formatCount(stats.zine.approved + stats.zine.featured)}
          waitingOn={`${formatCount(stats.zine.pending)} pending, ${formatCount(
            stats.zine.hidden
          )} hidden`}
        />
      </div>

      <div className="mt-10">
        <Performance />
      </div>
    </section>
  );
}
