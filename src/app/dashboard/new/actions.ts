"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { CREATE_ERRORS, pageType } from "@/lib/page-types";

/**
 * Creating a page.
 *
 * `create_page` does the work and owns the rules: it checks the type, the
 * names, and that the caller is signed in. This validates first only so
 * somebody gets told in words rather than through a raised exception.
 *
 * The one check that is not duplication is the handle. `create_page`
 * compares against `profiles` alone, while handles and usernames share
 * the `/@handle` namespace, so a page could take a handle that is
 * already somebody's username and neither would notice until two people
 * pointed at the same address. `check_username_available` spans both.
 */

export type CreateResult =
  | { ok: true; profileId: string; handle: string | null }
  | { ok: false; error: string; field?: string };

export async function createPage(
  _previous: CreateResult | null,
  form: FormData
): Promise<CreateResult> {
  const type = pageType(String(form.get("type") ?? ""));
  if (!type) return { ok: false, error: "Pick what kind of page this is." };

  const name = String(form.get("display_name") ?? "").trim();
  if (!name) {
    return { ok: false, error: "A name is needed.", field: "display_name" };
  }

  const handle = String(form.get("handle") ?? "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();

  if (handle && !/^[a-z0-9_.]{2,30}$/.test(handle)) {
    return {
      ok: false,
      error: "Handles use letters, numbers, dots and underscores.",
      field: "handle",
    };
  }

  const supabase = await createClient();

  if (handle) {
    const { data: free, error } = await supabase.rpc(
      "check_username_available",
      { p_username: handle }
    );
    if (error) {
      return { ok: false, error: "Could not check that handle. Try again." };
    }
    if (free === false) {
      return { ok: false, error: "That handle is taken.", field: "handle" };
    }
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

  const website = text(form.get("website"));
  const description = text(form.get("description"));

  const { data, error } = await supabase.rpc("create_page", {
    p_type: type.key,
    p_display_name: name,
    p_handle: handle || null,
    p_bio: text(form.get("bio")),
    p_location: text(form.get("location")),
    // The per-type name is required and is the same name. Asking twice
    // would be asking somebody to explain that their band is called what
    // their page is called.
    [type.nameArg]: name,
    ...(type.genres ? { p_genres: genres.length ? genres : null } : {}),
    ...(type.website
      ? {
          [`p_${type.key === "record_store" ? "store" : type.key}_website`]:
            website,
        }
      : {}),
    ...(type.description
      ? {
          [`p_${type.key === "record_store" ? "store" : type.key}_description`]:
            description,
        }
      : {}),
    ...(type.capacity ? { p_venue_capacity: capacity } : {}),
  });

  if (error) {
    const known = Object.entries(CREATE_ERRORS).find(([name]) =>
      error.message.includes(name)
    )?.[1];

    if (!known) console.error("create_page failed:", error.message);
    return { ok: false, error: known ?? "Could not create that. Try again." };
  }

  const created = data as { profile_id?: string; handle?: string } | null;
  if (!created?.profile_id) {
    return { ok: false, error: "Could not create that. Try again." };
  }

  revalidatePath("/dashboard");
  return {
    ok: true,
    profileId: created.profile_id,
    handle: created.handle ?? null,
  };
}

const text = (v: FormDataEntryValue | null): string | null =>
  String(v ?? "").trim() || null;
