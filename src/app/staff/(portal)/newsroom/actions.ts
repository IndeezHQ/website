"use server";

import { revalidatePath } from "next/cache";

import { getStaffSession } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import {
  QUEUE_ACTIONS,
  RPC,
  explainRpcError,
  type QueueAction,
} from "@/lib/zine";

/**
 * Moving an article through the newsroom.
 *
 * Runs as the signed in user, so the staff check inside the RPC is what
 * authorises this. The check below is a better error message, not the gate:
 * a server action is a public endpoint reachable by anyone who works out its
 * id, so it has to stand on its own rather than assume the layout ran first.
 *
 * The RPC writes to admin_action_log. The portal logs nothing itself: two
 * audit trails that disagree are worse than one.
 */
export async function setArticleStatus(
  id: string,
  status: QueueAction,
  reason?: string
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
    // Lands in admin_action_log.reason. A moderation decision with a stated
    // reason is the kind that can be reviewed later.
    p_reason: reason?.trim() || null,
  });

  if (error) {
    console.error("zine_set_status failed:", error.message);
    return { ok: false, error: explainRpcError(error) };
  }

  revalidatePath("/staff/newsroom");
  return { ok: true };
}
