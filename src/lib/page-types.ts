/**
 * The four kinds of page somebody can run, and what each one needs.
 *
 * Client safe: the create form reads it to decide which fields to show,
 * and the server action reads it to decide which to send.
 *
 * `create_page` takes a per-type name on top of `display_name`, and
 * requires it. In practice they are the same thing, so the form asks once
 * and fills both: making somebody type "Black Snake" twice to explain
 * that their artist is called what their page is called is not a question
 * worth asking.
 */

export type PageType = "artist" | "label" | "venue" | "record_store";

export const PAGE_TYPES: {
  key: PageType;
  label: string;
  blurb: string;
  /** The RPC argument carrying the per-type name. */
  nameArg: string;
  genres: boolean;
  website: boolean;
  description: boolean;
  capacity: boolean;
}[] = [
  {
    key: "artist",
    label: "Artist",
    blurb: "A band, a producer, a solo act.",
    nameArg: "p_artist_name",
    genres: true,
    website: false,
    description: false,
    capacity: false,
  },
  {
    key: "label",
    label: "Label",
    blurb: "A roster, run by you or a team.",
    nameArg: "p_label_name",
    genres: false,
    website: true,
    description: true,
    capacity: false,
  },
  {
    key: "venue",
    label: "Venue",
    blurb: "A room that puts gigs on.",
    nameArg: "p_venue_name",
    genres: false,
    website: true,
    description: false,
    capacity: true,
  },
  {
    key: "record_store",
    label: "Record store",
    blurb: "A shop, and the scene around it.",
    nameArg: "p_store_name",
    genres: false,
    website: true,
    description: true,
    capacity: false,
  },
];

export const pageType = (key: string) =>
  PAGE_TYPES.find((t) => t.key === key) ?? null;

/**
 * What create_page raises, in words somebody can act on.
 *
 * `handle_taken` should not be reachable: the form checks first, through
 * check_username_available, which spans usernames as well as handles.
 * create_page only checks profiles, so relying on it alone would let a
 * page take a handle that is already somebody's username.
 */
export const CREATE_ERRORS: Record<string, string> = {
  not_authenticated: "Your session has expired. Sign in again.",
  invalid_page_type: "Pick what kind of page this is.",
  display_name_required: "A name is needed.",
  handle_taken: "That handle is already taken.",
  artist_name_required: "A name is needed.",
  label_name_required: "A name is needed.",
  venue_name_required: "A name is needed.",
  store_name_required: "A name is needed.",
};
