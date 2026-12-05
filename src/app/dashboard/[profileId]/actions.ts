"use server";

import { revalidatePath } from "next/cache";

import { getIdentity } from "@/lib/identities";
import { createClient } from "@/lib/supabase/server";

/**
 * Saving a profile.
 *
 * `update_profile` checks has_page_role(profile_id, 'editor') in Postgres,
 * so that is the authorisation. The check below is a better error message
 * and nothing more: a server action is a public endpoint, so it cannot
 * assume the page that renders the form ran first.
 *
 * Every argument is sent on every save, including empty ones as explicit
 * nulls. The RPC treats null as "no change", so sending only what altered
 * would make clearing a field impossible.
 */

export type SaveResult =
  { ok: true } | { ok: false; error: string; field?: string };

const ERRORS: Record<string, { message: string; field?: string }> = {
  not_authenticated: { message: "Your session has expired. Sign in again." },
  insufficient_permissions: { message: "You cannot edit this profile." },
  handle_taken: { message: "That handle is already taken.", field: "handle" },
};

export async function saveProfile(
  _previous: SaveResult | null,
  form: FormData
): Promise<SaveResult> {
  const profileId = String(form.get("profileId") ?? "");

  const identity = await getIdentity(profileId);
  if (!identity) return { ok: false, error: "You cannot edit this profile." };

  const displayName = String(form.get("display_name") ?? "").trim();
  if (!displayName) {
    return { ok: false, error: "A name is needed.", field: "display_name" };
  }

  const handle = String(form.get("handle") ?? "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();

  /*
   * Checked here as well as in the database so the person gets told before
   * a round trip, and because the RPC's own error for a malformed handle is
   * not one you would want to show somebody.
   */
  if (handle && !/^[a-z0-9_.]{2,30}$/.test(handle)) {
    return {
      ok: false,
      error: "Handles can use letters, numbers, dots and underscores.",
      field: "handle",
    };
  }

  const genres = String(form.get("genres") ?? "")
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean);

  const capacityRaw = String(form.get("capacity") ?? "").trim();
  const capacity = capacityRaw ? Number(capacityRaw) : null;
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 0)) {
    return {
      ok: false,
      error: "Capacity should be a number.",
      field: "capacity",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_profile", {
    p_profile_id: profileId,
    p_display_name: displayName,
    p_handle: handle || null,
    p_bio: text(form.get("bio")),
    p_location: text(form.get("location")),
    p_website: text(form.get("website")),
    p_description: text(form.get("description")),
    p_genres: genres.length ? genres : null,
    p_capacity: capacity,
  });

  if (error) {
    const known = Object.entries(ERRORS).find(([name]) =>
      error.message.includes(name)
    )?.[1];

    if (!known) console.error("update_profile failed:", error.message);

    return {
      ok: false,
      error: known?.message ?? "Could not save that. Try again.",
      field: known?.field,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/${profileId}`);
  return { ok: true };
}

const text = (v: FormDataEntryValue | null): string | null =>
  String(v ?? "").trim() || null;
