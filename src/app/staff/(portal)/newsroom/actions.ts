"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff";
import { QUEUE_ACTIONS, RPC, type QueueAction } from "@/lib/zine";

/**
 * Moving an article through the queue.
 *
 * Runs as the signed in user, so the staff check in the RPC is what actually
 * authorises this. The check below is belt and braces and a better error
 * message, not the gate: a server action is a public endpoint, reachable by
 * anyone who can work out its id, so it has to stand on its own rather than
 * assume the layout ran first.
 *
 * The backend writes every mutation to admin_action_log. The portal does not
 * log anything itself: two audit trails that disagree are worse than one.
 */
export async function setArticleStatus(
  id: string,
  status: QueueAction
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!QUEUE_ACTIONS.includes(status)) {
    return { ok: false, error: "Unknown status" };
  }

  const session = await getStaffSession();
  if (!session?.isStaff) return { ok: false, error: "Not authorised" };

  const supabase = await createClient();
  const { error } = await supabase.rpc(RPC.setStatus, {
    p_article_id: id,
    p_status: status,
  });

  if (error) {
    if (error.code === "PGRST202") {
      return { ok: false, error: "The backend has not shipped this yet" };
    }
    console.error("set_article_status failed:", error.message);
    return { ok: false, error: "Could not save that" };
  }

  revalidatePath("/staff/newsroom");
  return { ok: true };
}
