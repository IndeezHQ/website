import { describe, expect, it } from "vitest";

import { CREATE_ERRORS, PAGE_TYPES, pageType } from "./page-types";

/**
 * What each kind of page needs.
 *
 * These exist because create_page's argument names are not guessable from
 * the type: a record store's fields are p_store_*, not p_record_store_*,
 * and getting one wrong fails the whole call with "could not find the
 * function", which reads like the backend is missing rather than like a
 * typo.
 */

describe("the page types", () => {
  it("covers exactly what create_page accepts", () => {
    expect(PAGE_TYPES.map((t) => t.key)).toEqual([
      "artist",
      "label",
      "venue",
      "record_store",
    ]);
  });

  it("knows the per-type name argument, which is required", () => {
    // create_page raises <type>_name_required without it, and the prefix
    // is not always the type: record_store uses p_store_name.
    expect(pageType("artist")?.nameArg).toBe("p_artist_name");
    expect(pageType("label")?.nameArg).toBe("p_label_name");
    expect(pageType("venue")?.nameArg).toBe("p_venue_name");
    expect(pageType("record_store")?.nameArg).toBe("p_store_name");
  });

  it("asks only a venue for a capacity", () => {
    expect(pageType("venue")?.capacity).toBe(true);
    for (const t of ["artist", "label", "record_store"]) {
      expect(pageType(t)?.capacity).toBe(false);
    }
  });

  it("asks only an artist for genres", () => {
    // artist_profiles is the only type-specific table with a genres
    // column, so offering it elsewhere would collect data with nowhere
    // to go.
    expect(pageType("artist")?.genres).toBe(true);
    for (const t of ["label", "venue", "record_store"]) {
      expect(pageType(t)?.genres).toBe(false);
    }
  });

  it("refuses a type that is not one of the four", () => {
    expect(pageType("fan")).toBeNull();
    expect(pageType("")).toBeNull();
    expect(pageType("something_new")).toBeNull();
  });

  it("has words for every error create_page raises", () => {
    for (const raised of [
      "not_authenticated",
      "invalid_page_type",
      "display_name_required",
      "handle_taken",
      "artist_name_required",
      "label_name_required",
      "venue_name_required",
      "store_name_required",
    ]) {
      expect(CREATE_ERRORS[raised], raised).toBeTruthy();
    }
  });
});
