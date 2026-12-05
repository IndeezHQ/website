"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

/** Ends the session and sends you back to the public site. */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
