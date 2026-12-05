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

/**
 * Signs an avatar or banner for the editor's preview.
 *
 * The buckets are private and the card function only signs them for the
 * public page, so an editor has to sign its own. Done as the signed in
 * user, which the bucket's select policy allows.
 */
async function signed(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bucket: "avatars" | "banners",
  key: string | null
): Promise<string | null> {
  if (!key) return null;
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrl(key, 3600);
  return data?.signedUrl ?? null;
}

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
  const identity = all.find((i) => i.profileId === profileId);
  if (!identity) return null;

  // Only for the one being edited. Signing every identity's pictures to
  // draw a list would be two round trips each for nothing.
  const supabase = await createClient();
  const [avatarUrl, bannerUrl] = await Promise.all([
    signed(supabase, "avatars", identity.avatarKey),
    signed(supabase, "banners", identity.bannerKey),
  ]);

  return { ...identity, avatarUrl, bannerUrl };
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
    avatarUrl: null,
    bannerUrl: null,
    myRole: asText(row.my_role),
    theme: parseTheme(row.theme_config),
    themeRaw:
      row.theme_config && typeof row.theme_config === "object"
        ? (row.theme_config as Record<string, unknown>)
        : {},
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;
