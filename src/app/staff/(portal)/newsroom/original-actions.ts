"use server";

import { revalidatePath } from "next/cache";

import { getStaffSession } from "@/lib/staff";
import { toSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { NOT_DEPLOYED, RPC, explainRpcError } from "@/lib/zine";
import { site } from "@/lib/site";

/**
 * Publishing an Indeez original.
 *
 * Writes a `zine_articles` row with `source_type = 'original'` whose `link`
 * points at the public page this site serves. The app treats it like any
 * other publisher link; only the destination differs. `p_link` is left out
 * so the backend's own default applies and the row and the page cannot
 * disagree by typo.
 *
 * **The body is not yet storable.** `zine_upsert_original` as specified
 * takes no `p_body`, and the schema may have no column for it. Rather than
 * silently dropping what someone wrote, this tries with the body and falls
 * back without it, reporting plainly which happened. The moment the backend
 * adds the parameter, the first attempt starts succeeding and the fallback
 * stops being reached. See ZINE_CONTRACT.md.
 */

export type PublishResult =
  | { ok: true; slug: string; url: string; bodySaved: boolean }
  | { ok: false; error: string };

export async function publishOriginal(
  _previous: PublishResult | null,
  form: FormData
): Promise<PublishResult> {
  const session = await getStaffSession();
  if (!session?.isStaff) return { ok: false, error: "Not authorised" };

  const title = String(form.get("title") ?? "").trim();
  const body = String(form.get("body") ?? "").trim();
  if (!title) return { ok: false, error: "A title is needed" };
  if (!body) return { ok: false, error: "There is no article here yet" };

  const articleId = String(form.get("id") ?? "").trim();

  /*
   * The slug is generated once and sent with every later edit so it cannot
   * drift. It is the article's link and has already been handed to the app,
   * so a changed slug is a dead link in somebody's feed that nothing would
   * tell us about.
   */
  const slug =
    String(form.get("slug") ?? "").trim() ||
    toSlug(title, articleId || crypto.randomUUID());

  const base = {
    p_title: title,
    p_slug: slug,
    p_description: String(form.get("description") ?? "").trim() || null,
    p_image_url: String(form.get("image_url") ?? "").trim() || null,
    p_status: String(form.get("status") ?? "approved"),
    ...(articleId ? { p_article_id: articleId } : {}),
  };

  const supabase = await createClient();

  // PostgREST matches named arguments, so an unknown one is not ignored:
  // the whole call fails to resolve and comes back as PGRST202.
  let bodySaved = true;
  let { error } = await supabase.rpc(RPC.upsertOriginal, {
    ...base,
    p_body: body,
  });

  if (error?.code === NOT_DEPLOYED) {
    bodySaved = false;
    ({ error } = await supabase.rpc(RPC.upsertOriginal, base));
  }

  if (error) {
    console.error("zine_upsert_original failed:", error.message);
    return { ok: false, error: explainRpcError(error) };
  }

  revalidatePath(`/zine/${slug}`);
  revalidatePath("/staff/newsroom");
  return { ok: true, slug, url: `${site.url}/zine/${slug}`, bodySaved };
}
