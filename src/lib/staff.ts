import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import { RPC } from "./zine";

/**
 * Who, if anyone, is allowed into the staff portal.
 *
 * The gate is `public.is_staff()`, a backend function over
 * `public.users.is_staff`, deliberately separate from `account_type` (an
 * in-product profile role) and from `profile_team_members` (admins of a
 * page, not of Indeez).
 *
 * The column is readable by its owner but **not writable**: a trigger
 * refuses any client-side change to it, because `authenticated` holds a
 * blanket update grant on `users` and without that guard a single PATCH
 * would have made anybody staff.
 *
 * Nothing here is the real security boundary either. Every staff read and
 * write goes through RLS or a SECURITY DEFINER RPC that checks `is_staff` in
 * Postgres, as the signed in user. This function decides what to *render*;
 * Postgres decides what may be *returned*.
 */

export type StaffSession = {
  userId: string;
  email: string | null;
  isStaff: boolean;
};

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

  const { data, error } = await supabase.rpc(RPC.isStaff);

  if (error) {
    /*
     * Deny, but say so. A failing check is not an answer, and it produces
     * exactly the same empty screen as a correctly locked door, so without
     * this line an outage looks like working security.
     */
    console.error("is_staff check failed:", error.message);
    return { userId: user.id, email: user.email ?? null, isStaff: false };
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    // Nothing but a literal true gets in.
    isStaff: data === true,
  };
}
