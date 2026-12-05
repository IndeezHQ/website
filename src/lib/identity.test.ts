import { describe, expect, it } from "vitest";

import { canEdit, showsCapacity, showsGenres, type Identity } from "./identity";
import { parseTheme } from "./theme";

/**
 * The shape and the field rules, which the client form imports.
 *
 * Kept apart from identities.ts so a client component cannot drag a
 * Supabase client into the browser bundle. The production build is what
 * enforces that split; these cover the rules themselves.
 */

const base: Identity = {
  profileId: "p-1",
  type: "venue",
  displayName: "The Windmill",
  handle: "windmill",
  bio: null,
  location: null,
  website: null,
  genres: [],
  capacity: null,
  avatarKey: null,
  bannerKey: null,
  avatarUrl: null,
  bannerUrl: null,
  myRole: "owner",
  theme: parseTheme(null),
  themeRaw: {},
};

describe("canEdit", () => {
  it("lets through the roles update_profile accepts", () => {
    for (const myRole of ["owner", "admin", "editor"]) {
      expect(canEdit({ ...base, myRole })).toBe(true);
    }
  });

  it("does not treat a missing role as permission", () => {
    // get_my_identities always returns one, 'owner' for anything you own.
    // If it ever came back empty that is a fault, not a licence.
    expect(canEdit({ ...base, myRole: null })).toBe(false);
  });

  it("keeps a viewer out of the form", () => {
    // update_profile would refuse them anyway. Saying so first beats a
    // form that fails on submit.
    expect(canEdit({ ...base, myRole: "viewer" })).toBe(false);
  });

  it("refuses a role it has never heard of", () => {
    expect(canEdit({ ...base, myRole: "something_new" })).toBe(false);
  });
});

describe("which fields a profile shows", () => {
  it("asks only a venue for a capacity", () => {
    expect(showsCapacity("venue")).toBe(true);
    for (const t of ["fan", "artist", "label", "record_store"]) {
      expect(showsCapacity(t)).toBe(false);
    }
  });

  it("does not ask a fan for genres", () => {
    expect(showsGenres("fan")).toBe(false);
    for (const t of ["artist", "label", "venue", "record_store"]) {
      expect(showsGenres(t)).toBe(true);
    }
  });
});

describe("you, against a thing you run", () => {
  it("treats the fan profile as the person", async () => {
    // Everyone gets one on signing up, and it is the only type that can
    // never hold team members: enforce_page_type_on_team_members refuses
    // the insert. So it is a structural difference, not a label.
    const { isPersonal, isPage } = await import("./identity");

    expect(isPersonal("fan")).toBe(true);
    expect(isPage("fan")).toBe(false);
  });

  it("treats everything else as a page", async () => {
    const { isPersonal, isPage } = await import("./identity");
    for (const type of ["artist", "label", "venue", "record_store"]) {
      expect(isPersonal(type)).toBe(false);
      expect(isPage(type)).toBe(true);
    }
  });

  it("does not call an unknown type personal", async () => {
    // A new profile type should land in the pages list, where it is
    // visible, rather than silently become somebody's identity.
    const { isPersonal } = await import("./identity");
    expect(isPersonal("something_new")).toBe(false);
  });
});
