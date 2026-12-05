import "server-only";

import { createClient, isConfigured } from "./supabase/server";

/**
 * A profile as a stranger sees it.
 *
 * Backed by `get_public_profile_card`, which is anon callable, so this
 * needs no login. `get_public_profile` could not be used: it raises when
 * auth.uid() is null, and everybody arriving from a shared link is logged
 * out. Same shape of problem as the song share page, same shape of fix.
 *
 * **Images are not available yet.** The card returns `avatar_key` and
 * `banner_key`, which are objects in a private bucket, and an anonymous
 * caller cannot sign them: Supabase answers every bucket with the same
 * "not found", including buckets that do not exist, which is RLS refusing
 * to say what is there. Until the RPC returns signed URLs the page falls
 * back to the Indeez mark.
 *
 * It reads `avatar_url` first regardless, so the day the backend starts
 * returning URLs the images appear with no change here.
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
  /** Null until the backend returns signed URLs rather than keys. */
  avatarUrl: string | null;
  bannerUrl: string | null;
};

/** Minutes, not days: a bio edit should show up on a shared link quickly. */
const REVALIDATE_SECONDS = 300;

export async function getProfileCard(
  handle: string
): Promise<ProfileCard | null> {
  if (!isConfigured()) return null;

  // The RPC takes the @ or leaves it, and is case insensitive, but there is
  // no reason to make it do the work.
  const clean = handle.trim().replace(/^@/, "").toLowerCase();
  if (!clean) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_profile_card", {
    p_handle: clean,
  });

  if (error) {
    console.error("get_public_profile_card failed:", error.message);
    return null;
  }

  const row = (Array.isArray(data) ? data[0] : data) as Record<
    string,
    unknown
  > | null;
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
  };
}

const asText = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v : null;

const count = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : 0;
};

export { REVALIDATE_SECONDS as PROFILE_REVALIDATE };
