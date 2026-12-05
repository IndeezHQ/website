import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import type { Identity } from "./identity";
import { parseTheme } from "./theme";

/**
 * Fetching the profiles a signed in person may act as.
 *
 * Not one thing. Everybody has a personal profile, and anyone running a
 * Page, an artist, label, venue or record store, holds a role on that too.
 * The app has a switcher for this and the web needs the same idea, or
 * "edit my profile" means nothing to the person who runs a label.
 *
 * `get_my_identities` returns every editable field in one call, so there is
 * no second fetch to populate the form. The shape and the field rules live
 * in `identity.ts`, which the client components import.
 */

export async function getMyIdentities(): Promise<Identity[]> {
  if (!isConfigured()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_identities");

  if (error) {
    if (!/not_authenticated/.test(error.message)) {
      console.error("get_my_identities failed:", error.message);
    }
    return [];
  }

  return (data ?? []).map(toIdentity).filter((i: Identity) => i.profileId);
}

export async function getIdentity(profileId: string): Promise<Identity | null> {
  const all = await getMyIdentities();
  // Looked up in the list rather than fetched directly, so a profile you
  // cannot act as is simply not there. The RPC is the authorisation.
  return all.find((i) => i.profileId === profileId) ?? null;
}

function toIdentity(row: Record<string, unknown>): Identity {
  return {
    profileId: String(row.profile_id ?? ""),
    type: String(row.type ?? "fan"),
    displayName: String(row.display_name ?? ""),
    handle: asText(row.handle),
    bio: asText(row.bio),
    location: asText(row.location),
    website: asText(row.website),
    genres: Array.isArray(row.genres) ? row.genres.map(String) : [],
    capacity: typeof row.capacity === "number" ? row.capacity : null,
    avatarKey: asText(row.avatar_key),
    bannerKey: asText(row.banner_key),
    myRole: asText(row.my_role),
    theme: parseTheme(row.theme_config),
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;
