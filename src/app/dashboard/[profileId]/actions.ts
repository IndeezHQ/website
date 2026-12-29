"use server";

import { revalidatePath } from "next/cache";

import { getIdentity } from "@/lib/identities";
import { createClient } from "@/lib/supabase/server";
import { isFontKey } from "@/lib/font";
import { DEFAULT_COLORS } from "@/lib/theme";
import { PATTERN_CHOICES } from "@/lib/pattern-keys";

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
    p_theme_config: readTheme(form, identity.themeRaw),
    // Empty means "no change", not "remove": there is no way to clear a
    // picture here, and sending null on every save would wipe one set in
    // the app the first time somebody edited their bio on the web.
    p_avatar_key: text(form.get("avatar_key")),
    p_banner_key: text(form.get("banner_key")),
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

/**
 * The look, read back off the form.
 *
 * The four keys this codebase knows are replaced outright, because a
 * partial would make turning a pattern off impossible. Anything else
 * already in the blob is carried through untouched: the column belongs to
 * the app, and a key the web has never been told about must survive
 * somebody editing their bio here.
 *
 * Patterns are validated against the same list the renderer uses: one
 * that is not on it would be stored, sync to the app, and then draw
 * nothing in either place. Fonts are not, because their list lives on
 * the backend and grows without this site shipping. See below.
 */
function readTheme(form: FormData, existing: Record<string, unknown>) {
  const font = String(form.get("font") ?? "");
  const pattern = String(form.get("pattern") ?? "");
  const shape = String(form.get("shape") ?? "circle");

  const known = PATTERN_CHOICES.some((p) => p.key === pattern);

  return {
    ...existing,
    colors: {
      text: hexOr(form.get("color_text"), DEFAULT_COLORS.text),
      accent: hexOr(form.get("color_accent"), DEFAULT_COLORS.accent),
      background: hexOr(
        form.get("color_background"),
        DEFAULT_COLORS.background
      ),
    },
    /*
     * Any key that looks like a key, which is deliberately not a
     * check against the faces this build knows about. The same
     * reasoning as the frame key below: the app and the backend add
     * faces without the website shipping, and a profile set in one of
     * them must survive somebody editing their bio here. Rejecting an
     * unrecognised key would clear it in both places.
     */
    font: isFontKey(font) && font !== "system" ? font : null,
    // No pattern at all, rather than a pattern with no key.
    overlay: known
      ? {
          pattern,
          color: hexOr(form.get("pattern_color"), DEFAULT_COLORS.accent),
          scale: clamp(Number(form.get("pattern_scale")), 20, 400, 160),
          opacity: clamp(Number(form.get("pattern_opacity")), 0, 1, 0.3),
        }
      : null,
    photo: {
      shape: ["circle", "square", "portrait", "star"].includes(shape)
        ? shape
        : "circle",
      frame: readFrame(form, existing),
    },
  };
}

/**
 * The frame key, which is deliberately not checked against our own list.
 *
 * The app ships frames before the website gets the art, and a key we do
 * not recognise still belongs to the person who chose it. Rejecting one
 * here would clear their frame the first time they edited a bio on the
 * web, and it would come back cleared in the app. So the only test is
 * that it looks like a key at all; anything else keeps what was stored.
 *
 * It is safe to store unrecognised: nothing renders a frame it cannot
 * find, so the value never reaches the page.
 */
function readFrame(
  form: FormData,
  existing: Record<string, unknown>
): string | null {
  const raw = String(form.get("frame") ?? "").trim();
  if (!raw) return null;
  if (/^[A-Za-z0-9_-]{1,64}$/.test(raw)) return raw;

  const photo = (existing.photo ?? {}) as Record<string, unknown>;
  return typeof photo.frame === "string" ? photo.frame : null;
}

const hexOr = (v: FormDataEntryValue | null, fallback: string): string => {
  const s = String(v ?? "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
};

const clamp = (n: number, lo: number, hi: number, fallback: number): number =>
  Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
