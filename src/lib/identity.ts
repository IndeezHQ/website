/**
 * What a profile is, and which fields it shows.
 *
 * Deliberately **not** `server-only`. The edit form is a client component
 * and needs the shape and the field rules, so they cannot live next to a
 * Supabase client. Fetching lives in `identities.ts`, which is server only.
 *
 * This is the second time the same split has been needed, after zine.ts and
 * zine-queue.ts, and the production build is what catches it both times:
 * `npm run verify` does not build, so this class of error only shows up on
 * a push to main or a manual build.
 */

import type { Theme } from "./theme";

export type Identity = {
  profileId: string;
  type: string;
  displayName: string;
  handle: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  genres: string[];
  capacity: number | null;
  avatarKey: string | null;
  bannerKey: string | null;
  /** Signed, for previewing what is already set. Null if nothing is. */
  avatarUrl: string | null;
  bannerUrl: string | null;
  /**
   * owner, admin, editor or viewer.
   *
   * Never actually null: get_my_identities returns 'owner' for anything
   * whose user_id is yours, which covers both your personal profile and
   * any page you created. The type stays nullable because a missing role
   * should not be read as permission.
   */
  myRole: string | null;
  /** The profile's own look. Gaps are filled with the app's defaults. */
  theme: Theme;
  /**
   * `theme_config` exactly as stored, before parsing.
   *
   * Kept so a save can merge rather than replace. The column is a blob
   * the app owns, and this codebase only knows four of its keys: writing
   * the parsed shape back would silently drop anything the app added
   * that the web has not been told about yet.
   */
  themeRaw: Record<string, unknown>;
};

/** Which roles may change a page. Mirrors has_page_role(..., 'editor'). */
const CAN_EDIT = ["owner", "admin", "editor"];

export function canEdit(identity: Identity): boolean {
  return identity.myRole !== null && CAN_EDIT.includes(identity.myRole);
}

/** How each kind of profile is described in the UI. */
export const PROFILE_TYPE_LABEL: Record<string, string> = {
  fan: "Fan",
  artist: "Artist",
  label: "Label",
  venue: "Venue",
  record_store: "Record store",
};

/**
 * Your own profile, as distinct from a page you run.
 *
 * Everyone gets a fan profile on signing up and it is the only kind that
 * can never have team members: `enforce_page_type_on_team_members` refuses
 * the insert. So the type is not a label here, it is the structural
 * difference between you and a thing you run.
 */
export const isPersonal = (type: string) => type === "fan";

/** Everything that is not you: artist, label, venue, record store. */
export const isPage = (type: string) => !isPersonal(type);

/** Only venues have a room; only pages have genres worth asking for. */
export const showsCapacity = (type: string) => type === "venue";
export const showsGenres = (type: string) =>
  ["artist", "label", "venue", "record_store"].includes(type);
