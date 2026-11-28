import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The staff gate.
 *
 * These are the tests worth having. The portal decides what to render, and
 * every way of getting that wrong either locks the team out or shows
 * internal pages to someone who should not see them.
 *
 * The strongest case here is the last one: a failing check must not read as
 * "not staff and that is fine", because a deny and an outage produce the
 * same empty screen and only one of them is worth waking up for.
 */

const getUser = vi.fn();
const rpc = vi.fn();
const maybeSingle = vi.fn();
const configured = vi.fn(() => true);

const from = vi.fn(() => ({
  select: () => ({ eq: () => ({ maybeSingle }) }),
}));

vi.mock("./supabase/server", () => ({
  createClient: async () => ({ auth: { getUser }, rpc, from }),
  isConfigured: () => configured(),
}));

const SIGNED_IN = {
  data: { user: { id: "u-1", email: "dpears@indeez.world" } },
};

afterEach(() => {
  vi.resetModules();
  getUser.mockReset();
  rpc.mockReset();
  maybeSingle.mockReset();
  configured.mockReturnValue(true);
  vi.restoreAllMocks();
});

async function session() {
  const { getStaffSession } = await import("./staff");
  return getStaffSession();
}

describe("getStaffSession", () => {
  it("returns nothing when nobody is signed in", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    await expect(session()).resolves.toBeNull();
  });

  it("returns nothing when the site has no Supabase credentials", async () => {
    configured.mockReturnValue(false);
    await expect(session()).resolves.toBeNull();
    expect(getUser).not.toHaveBeenCalled();
  });

  it("lets staff in, via the backend's own check", async () => {
    getUser.mockResolvedValue(SIGNED_IN);
    rpc.mockResolvedValue({ data: true, error: null });

    await expect(session()).resolves.toEqual({
      userId: "u-1",
      email: "dpears@indeez.world",
      isStaff: true,
    });
    expect(rpc).toHaveBeenCalledWith("is_staff");
  });

  it("keeps a signed in non-staff user out", async () => {
    getUser.mockResolvedValue(SIGNED_IN);
    rpc.mockResolvedValue({ data: false, error: null });

    const result = await session();
    // Signed in but not staff is a different state from signed out: the
    // layout redirects one and 404s the other.
    expect(result).toMatchObject({ userId: "u-1", isStaff: false });
  });

  it("reads the column while the backend has no is_staff function", async () => {
    getUser.mockResolvedValue(SIGNED_IN);
    rpc.mockResolvedValue({ error: { code: "PGRST202", message: "no fn" } });
    maybeSingle.mockResolvedValue({ data: { is_staff: true }, error: null });

    await expect(session()).resolves.toMatchObject({ isStaff: true });
    expect(from).toHaveBeenCalledWith("users");
  });

  it("denies, and says so in the logs, when the check itself fails", async () => {
    // A permission error is not an answer. It must not quietly become one,
    // or an outage looks exactly like a correctly locked door.
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    getUser.mockResolvedValue(SIGNED_IN);
    rpc.mockResolvedValue({ error: { code: "42501", message: "denied" } });

    await expect(session()).resolves.toMatchObject({ isStaff: false });
    expect(logged).toHaveBeenCalled();
  });

  it("treats anything other than a literal true as not staff", async () => {
    getUser.mockResolvedValue(SIGNED_IN);
    for (const data of [null, undefined, "true", 1, {}]) {
      vi.resetModules();
      rpc.mockResolvedValue({ data, error: null });
      await expect(session()).resolves.toMatchObject({ isStaff: false });
    }
  });
});
