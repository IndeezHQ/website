/**
 * Slugs for original Zine articles.
 *
 * The slug is part of the article's `link`, which is stored on the row and
 * handed to the mobile app, so **it must not change once published**. A
 * renamed slug is a dead link in someone's feed, and we would not find out.
 *
 * Shape is `some-article-title-a1b2c3`: readable, plus a short id so two
 * pieces with the same headline cannot collide. Title words are capped so a
 * long headline does not produce an unusable URL.
 */

const MAX_WORDS = 8;
const SUFFIX_LENGTH = 6;

export function toSlug(title: string, id: string): string {
  const words = title
    .toLowerCase()
    .normalize("NFKD")
    // Strip accents, so "Beyoncé" becomes "beyonce" rather than "beyonc".
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_WORDS);

  const suffix = shortId(id);

  // A title of only punctuation or non-Latin script leaves nothing usable.
  // The id alone is a worse URL but still a working one.
  return words.length ? `${words.join("-")}-${suffix}` : suffix;
}

/** The trailing id, which is what makes a slug unique. */
function shortId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return cleaned.slice(0, SUFFIX_LENGTH) || "article";
}

/** Slugs are lowercase, so a link typed in any case still resolves. */
export function normaliseSlug(slug: string): string {
  return slug.trim().toLowerCase();
}
