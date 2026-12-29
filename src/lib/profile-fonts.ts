import "server-only";

import type { Font } from "./font";
import { BUNDLED_FONTS, remoteFontUrl } from "./font";
import { isConfigured } from "./supabase/server";

/**
 * The faces the backend serves, read at runtime rather than listed here.
 *
 * This is the whole point of the change: a new face is a new row and a
 * new file, and the site picks it up without a deploy. Hardcoding the
 * list is how it drifted last time.
 *
 * Read as `anon`. `get_profile_fonts()` is granted to anon and the
 * bucket is public, so a logged out visitor looking at somebody's
 * profile gets the same face the app shows them.
 *
 * Keys never change, because they are stored in people's profiles. A
 * revised face gets a new `storage_key` and the row repoints, so files
 * are never overwritten and the URLs cache for ever.
 */

type Row = {
  key?: unknown;
  storage_key?: unknown;
  label?: unknown;
  sort_order?: unknown;
};

/**
 * An hour. The list changes when somebody adds a face, which is rare,
 * and a stale hour costs a profile the system font for an hour rather
 * than anything breaking.
 */
const REVALIDATE_SECONDS = 3600;

export async function getRemoteFonts(): Promise<Font[]> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!isConfigured() || !base || !key) return [];

  let response: Response;
  try {
    response = await fetch(
      `${base.replace(/\/$/, "")}/rest/v1/rpc/get_profile_fonts`,
      {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: "{}",
        next: { revalidate: REVALIDATE_SECONDS },
      }
    );
  } catch {
    // A profile in the system face beats a profile that will not render.
    return [];
  }

  if (!response.ok) {
    console.error("get_profile_fonts failed:", response.status);
    return [];
  }

  let rows: Row[];
  try {
    rows = (await response.json()) as Row[];
  } catch {
    return [];
  }

  return (Array.isArray(rows) ? rows : [])
    .map(toFont)
    .filter((f): f is Font => f !== null);
}

function toFont(row: Row | null): Font | null {
  // PostgREST will not send a null row, but this is parsing a response
  // from over the wire and one bad element should cost one face.
  if (!row || typeof row !== "object") return null;

  const key = text(row.key);
  const storageKey = text(row.storage_key);
  if (!key || !storageKey) return null;

  return {
    key,
    // Labels are display only and may be absent; the key always reads.
    label: text(row.label) ?? key,
    src: remoteFontUrl(storageKey),
    // Every file in the bucket is a TTF. `format()` is a hint the
    // browser uses to skip a download it cannot use, so getting it
    // wrong here would silently drop the face.
    format: "truetype",
  };
}

const text = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/**
 * The one face a profile is set in, or null.
 *
 * A page shows one profile, so it needs one `@font-face`, not fifty.
 * The backend's set is checked first and the site's own files second:
 * if a key ever existed in both, the backend is the newer source.
 *
 * Null for a key nobody has a file for, which is the right answer
 * rather than a failure. The name still goes in the `font-family`, the
 * browser cannot find it, and the system stack takes over, exactly as
 * the app behaves with a face it has not got.
 */
export async function getProfileFont(key: string | null): Promise<Font | null> {
  if (!key) return null;

  const remote = await getRemoteFonts();
  return (
    remote.find((f) => f.key === key) ??
    BUNDLED_FONTS.find((f) => f.key === key) ??
    null
  );
}
