"use client";

import { useActionState } from "react";

import { saveProfile, type SaveResult } from "./actions";
import { ImageField } from "./image-field";
import { ThemeFields } from "./theme-fields";

import type { Font } from "@/lib/font";

import { showsCapacity, showsGenres, type Identity } from "@/lib/identity";

/**
 * The edit form, mirroring the app's Edit Profile screen.
 *
 * Which fields appear depends on what the profile is: a fan has no genres
 * and no capacity, and only a venue has a room size. Showing every field to
 * everybody would be the easier build and the worse form.
 *
 * Avatar and banner are missing on purpose. They are storage keys, so
 * changing them needs the upload pipeline, which is a separate piece of
 * work. The note at the bottom says so rather than leaving a gap.
 */

const field =
  "border-line bg-surface focus:border-fg/40 text-fg mt-1.5 w-full rounded-xl border px-4 py-3 text-base outline-none";
const label = "text-muted block text-xs tracking-wide uppercase";

export function ProfileForm({
  identity,
  fonts,
}: {
  identity: Identity;
  fonts: Font[];
}) {
  const [state, action, pending] = useActionState<SaveResult | null, FormData>(
    saveProfile,
    null
  );

  const bad = (name: string) =>
    state && !state.ok && state.field === name
      ? "border-accent"
      : "border-line";

  return (
    <form action={action} className="mt-8 flex max-w-xl flex-col gap-4">
      <input type="hidden" name="profileId" value={identity.profileId} />

      <label className={label}>
        Name
        <input
          name="display_name"
          required
          defaultValue={identity.displayName}
          className={`${field} ${bad("display_name")} normal-case`}
        />
      </label>

      <label className={label}>
        Handle
        <input
          name="handle"
          defaultValue={identity.handle ?? ""}
          placeholder="@yourname"
          className={`${field} ${bad("handle")} normal-case`}
        />
      </label>
      <p className="text-faint -mt-2 text-xs">
        This is the address people will find you at. Letters, numbers, dots and
        underscores.
      </p>

      <label className={label}>
        Bio
        <textarea
          name="bio"
          rows={3}
          defaultValue={identity.bio ?? ""}
          placeholder="Tell people about it"
          className={`${field} normal-case`}
        />
      </label>

      <label className={label}>
        Location
        <input
          name="location"
          defaultValue={identity.location ?? ""}
          className={`${field} normal-case`}
        />
      </label>

      <label className={label}>
        Website
        <input
          name="website"
          type="url"
          defaultValue={identity.website ?? ""}
          placeholder="https://"
          className={`${field} normal-case`}
        />
      </label>

      {showsGenres(identity.type) && (
        <>
          <label className={label}>
            Genres
            <input
              name="genres"
              defaultValue={identity.genres.join(", ")}
              placeholder="e.g. House, Techno"
              className={`${field} normal-case`}
            />
          </label>
          <p className="text-faint -mt-2 text-xs">Separate them with commas.</p>
        </>
      )}

      {showsCapacity(identity.type) && (
        <label className={label}>
          Capacity
          <input
            name="capacity"
            inputMode="numeric"
            defaultValue={identity.capacity ?? ""}
            placeholder="e.g. 500"
            className={`${field} ${bad("capacity")} normal-case`}
          />
        </label>
      )}

      <fieldset className="border-line-soft mt-2 flex flex-col gap-5 rounded-2xl border p-5">
        <legend className="text-muted px-2 text-xs tracking-wide uppercase">
          Pictures
        </legend>

        <ImageField
          name="avatar_key"
          bucket="avatars"
          caption="Profile picture"
          hint="Square works best. JPEG, PNG or WebP, up to 5MB."
          initialKey={identity.avatarKey}
          initialUrl={identity.avatarUrl}
          aspect="1 / 1"
          rounded="rounded-full"
        />

        <ImageField
          name="banner_key"
          bucket="banners"
          caption="Banner"
          hint="Shown at 2:1 and cropped from the centre, so keep the subject middle. Up to 10MB."
          initialKey={identity.bannerKey}
          initialUrl={identity.bannerUrl}
          aspect="2 / 1"
          rounded="rounded-lg"
        />
      </fieldset>

      <ThemeFields theme={identity.theme} fonts={fonts} />

      <div className="mt-2 flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="bg-accent rounded-full px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Saving" : "Save changes"}
        </button>

        {state?.ok && (
          <p role="status" className="text-accent text-sm">
            Saved. It is live in the app too.
          </p>
        )}
      </div>

      {state && !state.ok && (
        <p role="alert" className="text-accent text-sm">
          {state.error}
        </p>
      )}
    </form>
  );
}
