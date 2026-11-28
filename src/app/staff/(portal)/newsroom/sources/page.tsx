import Link from "next/link";

import { AddSourceForm } from "./add-source-form";
import { SourceRow } from "./source-row";

import { getSources } from "@/lib/zine-sources";

/**
 * The publications the Zine pulls from.
 *
 * Mostly a control panel for two switches. Sources that are failing or
 * blocked sort to the top, because the list is read when something has gone
 * wrong far more often than when nothing has.
 */
export const metadata = { title: "Sources" };

const EMPTY: Record<string, { title: string; body: string }> = {
  unconfigured: {
    title: "No Supabase credentials",
    body: "This environment has no NEXT_PUBLIC_SUPABASE_URL, so there is nothing to read.",
  },
  not_ready: {
    title: "Waiting on the backend",
    body: "The source RPCs are written but not applied to the database yet. This page fills in on its own once they are.",
  },
  failed: {
    title: "Could not load the sources",
    body: "The call failed rather than returning nothing. Worth a look at the server logs.",
  },
};

export default async function SourcesPage() {
  const list = await getSources();

  return (
    <section>
      <Link
        href="/staff/newsroom"
        className="text-faint hover:text-fg text-xs transition-colors"
      >
        Back to the newsroom
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Sources</h2>
        <AddSourceForm />
      </div>

      <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">
        Where the feed comes from. Pausing a source stops it being fetched at
        all; sending it to pending keeps reading it but holds each article back
        for someone to look at.
      </p>

      {!list.ok ? (
        <div className="border-line-soft bg-surface/40 mt-6 rounded-2xl border p-8 text-center">
          <p className="font-medium">{EMPTY[list.reason].title}</p>
          <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">
            {EMPTY[list.reason].body}
          </p>
        </div>
      ) : list.sources.length === 0 ? (
        <div className="border-line-soft bg-surface/40 mt-6 rounded-2xl border p-8 text-center">
          <p className="font-medium">No sources yet</p>
          <p className="text-muted mt-2 text-sm">
            Nothing will arrive in the newsroom until one is added.
          </p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {list.sources.map((source) => (
            <SourceRow key={source.id} source={source} />
          ))}
        </ul>
      )}
    </section>
  );
}
