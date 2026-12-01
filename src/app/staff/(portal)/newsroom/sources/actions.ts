"use server";

import { revalidatePath } from "next/cache";

import { getStaffSession } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { RPC, explainRpcError } from "@/lib/zine";

/**
 * Changing a source.
 *
 * Like the article actions, these stand on their own rather than trusting
 * that the layout ran: a server action is a public endpoint. The RPCs are
 * SECURITY DEFINER and write admin_action_log, which is why nothing here
 * touches the tables directly.
 *
 * The parameter names below are the website's proposal. The backend named
 * these three RPCs but did not give their signatures, so if they are wrong
 * the call fails to resolve and the UI says the backend has not shipped it,
 * which is a safe way to be wrong. Tracked in ZINE_CONTRACT.md.
 */

type Result = { ok: true } | { ok: false; error: string };

async function callAsStaff(
  rpc: string,
  args: Record<string, unknown>
): Promise<Result> {
  const session = await getStaffSession();
  if (!session?.isStaff) return { ok: false, error: "Not authorised" };

  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, args);

  if (error) {
    console.error(`${rpc} failed:`, error.message);
    return { ok: false, error: explainRpcError(error) };
  }

  revalidatePath("/staff/newsroom/sources");
  return { ok: true };
}

/** Stop or resume fetching a publication at all. */
export async function setSourceEnabled(
  id: string,
  enabled: boolean
): Promise<Result> {
  return callAsStaff(RPC.sourceSetEnabled, {
    p_source_id: id,
    p_enabled: enabled,
  });
}

/**
 * Turn a source's auto approve on or off.
 *
 * Goes through the upsert because there is no dedicated RPC for it. That is
 * heavier than it should be for a toggle, and it is the one flag most likely
 * to be reached for in a hurry, so a `zine_source_set_auto_approve` has been
 * asked for.
 */
export async function setSourceAutoApprove(
  id: string,
  autoApprove: boolean
): Promise<Result> {
  return callAsStaff(RPC.sourceUpsert, {
    p_source_id: id,
    p_auto_approve: autoApprove,
  });
}

export type AddSourceResult = Result;

export async function addSource(
  _previous: AddSourceResult | null,
  form: FormData
): Promise<AddSourceResult> {
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { ok: false, error: "A name is needed" };

  const feedUrl = String(form.get("feed_url") ?? "").trim();
  // Not null in the schema, so this is a database error if it slips past.
  if (!feedUrl) return { ok: false, error: "A feed address is needed" };

  // The check constraint allows these two and nothing else.
  const kind = String(form.get("kind") ?? "rss");
  if (kind !== "rss" && kind !== "atom") {
    return { ok: false, error: "A feed is either RSS or Atom" };
  }

  return callAsStaff(RPC.sourceUpsert, {
    p_name: name,
    p_feed_url: feedUrl,
    p_country: String(form.get("country") ?? "").trim() || null,
    p_kind: kind,
    // New sources start gated. Auto approve suits a publication we already
    // trust; one nobody has read yet should be looked at first.
    p_auto_approve: false,
    p_enabled: true,
  });
}
