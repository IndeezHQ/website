"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { createPage, type CreateResult } from "./actions";

import { PAGE_TYPES, pageType } from "@/lib/page-types";
import { site } from "@/lib/site";

/**
 * Making an artist, label, venue or record store page.
 *
 * Which fields appear depends on what is being made. A venue has a room
 * size and a label does not; showing every field to everybody would be
 * the easier build and the worse form, and it would also suggest the
 * backend wants data it has no column for.
 *
 * The type is chosen first and visibly, because it is the one thing that
 * cannot be changed afterwards: `create_page` writes a row in a
 * type-specific table, and there is no RPC to move it.
 */

const field =
  "border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-3 text-base normal-case outline-none";
const label = "text-muted block text-xs tracking-wide uppercase";

export function CreatePageForm() {
  const [type, setType] = useState<string>("");
  const [handle, setHandle] = useState("");
  const [state, action, pending] = useActionState<
    CreateResult | null,
    FormData
  >(createPage, null);

  const chosen = pageType(type);

  if (state?.ok) {
    return (
      <div className="border-line-soft bg-surface/40 mt-8 rounded-2xl border p-6">
        <p className="font-medium">Page created</p>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          It exists in the app too, and you are its owner.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href={`/dashboard/${state.profileId}`}
            className="bg-accent rounded-full px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Set it up
          </Link>
          {state.handle && (
            <Link
              href={`/@${state.handle}`}
              className="border-line hover:border-fg/30 rounded-full border px-5 py-2.5 text-sm transition-colors"
            >
              View the page
            </Link>
          )}
          <Link
            href="/dashboard"
            className="text-faint hover:text-fg self-center text-xs transition-colors"
          >
            Back to your dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 flex max-w-xl flex-col gap-4">
      <fieldset>
        <legend className={label}>What is it</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PAGE_TYPES.map((t) => (
            <label
              key={t.key}
              className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                type === t.key
                  ? "border-accent bg-accent/15"
                  : "border-line hover:border-fg/30"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={t.key}
                checked={type === t.key}
                onChange={() => setType(t.key)}
                className="sr-only"
              />
              <span className="block text-sm font-medium">{t.label}</span>
              <span className="text-faint mt-1 block text-xs">{t.blurb}</span>
            </label>
          ))}
        </div>
        <p className="text-faint mt-2 text-xs">
          This cannot be changed later, so pick carefully.
        </p>
      </fieldset>

      {chosen && (
        <>
          <label className={label}>
            Name
            <input name="display_name" required className={field} />
          </label>

          <label className={label}>
            Handle
            <input
              name="handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@thename"
              className={field}
            />
          </label>
          <p className="text-faint -mt-2 text-xs break-all">
            {handle.trim()
              ? `People will find it at ${site.domain}/@${handle.trim().replace(/^@/, "").toLowerCase()}`
              : "Optional, but it is how people link to the page."}
          </p>

          <label className={label}>
            Bio
            <textarea name="bio" rows={3} className={field} />
          </label>

          <label className={label}>
            Location
            <input name="location" className={field} />
          </label>

          {chosen.genres && (
            <>
              <label className={label}>
                Genres
                <input
                  name="genres"
                  placeholder="e.g. House, Techno"
                  className={field}
                />
              </label>
              <p className="text-faint -mt-2 text-xs">
                Separate them with commas.
              </p>
            </>
          )}

          {chosen.description && (
            <label className={label}>
              Description
              <textarea name="description" rows={2} className={field} />
            </label>
          )}

          {chosen.capacity && (
            <label className={label}>
              Capacity
              <input name="capacity" inputMode="numeric" className={field} />
            </label>
          )}

          {chosen.website && (
            <label className={label}>
              Website
              <input
                name="website"
                type="url"
                placeholder="https://"
                className={field}
              />
            </label>
          )}

          <button
            type="submit"
            disabled={pending}
            className="bg-accent mt-2 self-start rounded-full px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Creating" : `Create the ${chosen.label.toLowerCase()}`}
          </button>
        </>
      )}

      {state && !state.ok && (
        <p role="alert" className="text-accent text-sm">
          {state.error}
        </p>
      )}
    </form>
  );
}
