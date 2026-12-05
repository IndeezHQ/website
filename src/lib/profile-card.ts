import "server-only";

import { isConfigured } from "./supabase/server";
import { parseTheme, type Theme } from "./theme";

/**
 * A profile as a stranger sees it.
 *
 * Read from the `profile-card` edge function rather than the
 * `get_public_profile_card` RPC, for one reason: avatars and banners live
 * in private buckets and an anonymous caller cannot sign them. The RPC can
 * only hand back storage keys, which are useless to a logged out visitor.
 * The function runs as the service role and signs them, so the page gets
 * URLs that actually load.
 *
 * Same shape as `song-card`, and for the same reason. See `src/lib/song.ts`.
 *
 * `avatar_key` and `banner_key` still come back and are deliberately
 * ignored: a key rendered as an image source is a broken image on every
 * shared profile.
 */

export type ProfileCard = {
  profileId: string;
  type: string;
  displayName: string;
  handle: string;
  bio: string | null;
  location: string | null;
  genres: string[];
  website: string | null;
  verified: boolean;
  followerCount: number;
  avatarUrl: string | null;
  bannerUrl: string | null;
  /** The profile's own look. Always present: gaps take the app's defaults. */
  theme: Theme;
};

/**
 * Minutes, not days: a bio edit should show up on a shared link quickly.
 * Comfortably inside the hour the signed image URLs last, so a visitor
 * served a cached card never gets an expired signature.
 */
const REVALIDATE_SECONDS = 300;

function endpoint(): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base.replace(/\/$/, "")}/functions/v1/profile-card` : null;
}

export async function getProfileCard(
  handle: string
): Promise<ProfileCard | null> {
  if (!isConfigured()) return null;

  // The function tolerates the @ and the case, but there is no reason to
  // make it do the work, and it refuses an empty handle with a 400.
  const clean = handle.trim().replace(/^@/, "").toLowerCase();
  if (!clean) return null;

  const url = endpoint();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  let response: Response;
  try {
    response = await fetch(`${url}?handle=${encodeURIComponent(clean)}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: REVALIDATE_SECONDS },
    });
  } catch {
    // A profile link that renders a plain 404 beats one that 500s.
    return null;
  }

  // 404 is the ordinary answer for a handle nobody holds.
  if (!response.ok) return null;

  let row: Record<string, unknown> | null;
  try {
    row = (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }

  if (!row?.profile_id || !row?.handle) return null;

  return {
    profileId: String(row.profile_id),
    type: String(row.type ?? "fan"),
    displayName: String(row.display_name ?? row.handle),
    handle: String(row.handle),
    bio: asText(row.bio),
    location: asText(row.location),
    genres: Array.isArray(row.genres) ? row.genres.map(String) : [],
    website: asText(row.website),
    verified: row.verified === true,
    followerCount: count(row.follower_count),
    avatarUrl: asText(row.avatar_url),
    bannerUrl: asText(row.banner_url),
    theme: parseTheme(row.theme_config),
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;

const count = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : 0;
};

export { REVALIDATE_SECONDS as PROFILE_REVALIDATE };
