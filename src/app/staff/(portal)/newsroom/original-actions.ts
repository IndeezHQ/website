"use server";

import { revalidatePath } from "next/cache";

import { getStaffSession } from "@/lib/staff";
import { toSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { RPC } from "@/lib/zine";
import { site } from "@/lib/site";

/**
 * Publishing an Indeez original.
 *
 * Writes a `zine_articles` row with `source_type = 'original'` whose `link`
 * points at the public page this site then serves. The app treats it like
 * any other publisher link; only the destination differs.
 *
 * Like the queue action, this stands on its own rather than trusting that
 * the layout ran: a server action is a public endpoint.
 */

export type PublishResult =
  { ok: true; slug: string; url: string } | { ok: false; error: string };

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

  const id = String(form.get("id") ?? "").trim() || crypto.randomUUID();

  /*
   * The slug is generated once, on the first publish, and sent with every
   * later edit so it cannot drift. It is stored as the article's link and
   * has already been handed to the app, so a changed slug is a dead link in
   * somebody's feed that nothing would tell us about.
   */
  const slug = String(form.get("slug") ?? "").trim() || toSlug(title, id);
  const url = `${site.url}/zine/${slug}`;

  const supabase = await createClient();
  const { error } = await supabase.rpc(RPC.upsertOriginal, {
    p_id: id,
    p_slug: slug,
    p_title: title,
    p_description: String(form.get("description") ?? "").trim() || null,
    p_image_url: String(form.get("image_url") ?? "").trim() || null,
    p_body: body,
    p_author: String(form.get("author") ?? "").trim() || null,
    p_link: url,
    p_status: String(form.get("status") ?? "approved"),
  });

  if (error) {
    if (error.code === "PGRST202") {
      return { ok: false, error: "The backend has not shipped this yet" };
    }
    console.error("upsert_original_article failed:", error.message);
    return { ok: false, error: "Could not publish that" };
  }

  revalidatePath(`/zine/${slug}`);
  revalidatePath("/staff/newsroom");
  return { ok: true, slug, url };
}
