import "server-only";

import { createClient, isConfigured } from "./supabase/server";

/**
 * Who, if anyone, is allowed into the staff portal.
 *
 * The gate is `public.users.is_staff`, which the backend owns. It is
 * deliberately separate from `account_type` (an in-product profile role) and
 * from `profile_team_members` (admins of a page, not of Indeez).
 *
 * Nothing here is the real security boundary. Every staff read and write
 * goes through RLS or a SECURITY DEFINER RPC that checks `is_staff` in
 * Postgres, as the signed in user. This function decides what to *render*;
 * Postgres decides what may be *returned*. A hidden menu item is not
 * security, and neither is this.
 */

export type StaffSession = {
  userId: string;
  email: string | null;
  isStaff: boolean;
};

/**
 * The backend's own check, which all staff RPCs use. Preferred over reading
 * the column, because it keeps one definition of "staff" rather than two.
 */
const IS_STAFF_RPC = "is_staff";

/**
 * Returns null when nobody is signed in. Returns a session with
 * `isStaff: false` when someone is signed in but is not staff, so the caller
 * can tell "log in" apart from "you are not allowed", without the portal
 * ever telling the visitor which it was.
 */
export async function getStaffSession(): Promise<StaffSession | null> {
  if (!isConfigured()) return null;

  const supabase = await createClient();

  // getUser revalidates with Supabase. getSession would trust the cookie,
  // which is a decoded JWT the browser could have written.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    isStaff: await readIsStaff(supabase),
  };
}

type Client = Awaited<ReturnType<typeof createClient>>;

async function readIsStaff(supabase: Client): Promise<boolean> {
  const viaRpc = await supabase.rpc(IS_STAFF_RPC);
  if (!viaRpc.error) return viaRpc.data === true;

  /*
   * PGRST202 is "no such function": the backend has not shipped it yet.
   * Fall back to reading the column as the signed in user, which RLS still
   * governs. Any other error is a real failure and must not be read as
   * "not staff by default is fine", because it is the same answer a working
   * deny gives and would hide an outage behind an empty portal.
   */
  if (viaRpc.error.code !== "PGRST202") {
    console.error("is_staff check failed:", viaRpc.error.message);
    return false;
  }

  const { data, error } = await supabase
    .from("users")
    .select("is_staff")
    .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "")
    .maybeSingle();

  if (error) {
    console.error("is_staff column read failed:", error.message);
    return false;
  }

  return data?.is_staff === true;
}
