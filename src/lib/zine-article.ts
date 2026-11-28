import "server-only";

import { createClient, isConfigured } from "./supabase/server";
import { normaliseSlug } from "./slug";
import { PUBLIC_STATUSES } from "./zine";

/**
 * Reading a published original article for its public page.
 *
 * Unlike the newsroom queue, this is a plain table read rather than an RPC.
 * Spec §6 gives `zine_articles` RLS that lets the public read approved and
 * featured rows, so an anonymous visitor can do this directly and there is
 * no reason to invent an endpoint for it.
 *
 * The status filter is here as well as in RLS on purpose. If the policy is
 * ever loosened, a draft should still not render just because this file
 * forgot to ask.
 */

export type ZineArticle = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  image_url: string | null;
  /** The staff writer. The schema carries this in `publisher`, the same
   *  field a fed article uses for its publication: there is no `author`
   *  column, only `author_user_id`. */
  publisher: string | null;
  published_at: string | null;
  /** Markdown. Only ever set on originals; feed articles never have one. */
  body: string;
};

export async function getPublishedArticle(
  slug: string
): Promise<ZineArticle | null> {
  if (!isConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("zine_articles")
    .select(
      "id, slug, title, description, image_url, publisher, published_at, body"
    )
    .eq("slug", normaliseSlug(slug))
    .eq("source_type", "original")
    .in("status", PUBLIC_STATUSES)
    .maybeSingle();

  if (error) {
    /*
     * A missing table, or a missing column, is expected while the backend
     * is still building this. 42703 is "no such column", which is what a
     * schema that has not grown `body` yet returns.
     */
    const expected = ["42P01", "PGRST205", "42703"];
    if (!expected.includes(error.code)) {
      console.error("zine article read failed:", error.message);
    }
    return null;
  }

  if (!data?.title || !data?.slug) return null;

  return {
    id: String(data.id),
    slug: String(data.slug),
    title: String(data.title),
    description: data.description ?? null,
    image_url: data.image_url ?? null,
    publisher: data.publisher ?? null,
    published_at: data.published_at ?? null,
    body: typeof data.body === "string" ? data.body : "",
  };
}

/** Every published original, for the sitemap. Empty rather than throwing. */
export async function listPublishedSlugs(): Promise<
  { slug: string; published_at: string | null }[]
> {
  if (!isConfigured()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("zine_articles")
    .select("slug, published_at")
    .eq("source_type", "original")
    .in("status", PUBLIC_STATUSES);

  if (error) return [];

  return (data ?? [])
    .filter((r): r is { slug: string; published_at: string | null } =>
      Boolean(r?.slug)
    )
    .map((r) => ({ slug: r.slug, published_at: r.published_at ?? null }));
}
