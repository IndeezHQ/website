"use client";

import { useActionState, useState } from "react";

import { addSource, type AddSourceResult } from "./actions";

/**
 * Adding a publication.
 *
 * A manual source has no feed to fetch, so the address field goes away
 * rather than sitting there required and unfillable. Under the Radar blocks
 * automated fetching, which is what that kind exists for.
 */

const field =
  "border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm outline-none";
const label = "text-muted block text-xs tracking-wide uppercase";

export function AddSourceForm() {
  const [kind, setKind] = useState("rss");
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<
    AddSourceResult | null,
    FormData
  >(addSource, null);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-line hover:border-fg/30 rounded-full border px-4 py-2 text-xs transition-colors"
      >
        Add a source
      </button>
    );
  }

  return (
    <form
      action={action}
      className="border-line-soft bg-surface/40 mt-4 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2"
    >
      <label className={label}>
        Name
        <input name="name" required className={`${field} normal-case`} />
      </label>

      <label className={label}>
        Country
        <input
          name="country"
          placeholder="UK"
          className={`${field} normal-case`}
        />
      </label>

      <label className={label}>
        How it is pulled
        <select
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className={`${field} normal-case`}
        >
          <option value="rss">RSS feed</option>
          <option value="atom">Atom feed</option>
          <option value="manual">Manual, cannot be fetched</option>
        </select>
      </label>

      {kind !== "manual" && (
        <label className={label}>
          Feed address
          <input
            name="feed_url"
            type="url"
            required
            placeholder="https://"
            className={`${field} normal-case`}
          />
        </label>
      )}

      <p className="text-faint text-xs sm:col-span-2">
        New sources go to the pending queue rather than publishing straight
        away. Turn that off once you have read a few of them.
      </p>

      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="bg-accent rounded-full px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Adding" : "Add source"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-faint hover:text-fg text-xs transition-colors"
        >
          Cancel
        </button>
      </div>

      {state && !state.ok && (
        <p role="alert" className="text-accent text-sm sm:col-span-2">
          {state.error}
        </p>
      )}
    </form>
  );
}
