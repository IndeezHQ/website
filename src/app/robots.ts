import type { MetadataRoute } from "next";

import { site } from "@/lib/site";

/**
 * Sign in and sign up are placeholders and carry `noindex` of their own.
 * Disallowing them here too keeps them out of crawl budget entirely rather
 * than relying on a crawler fetching the page to discover it should not.
 *
 * /join is disallowed for a different reason. Its query string carries an
 * invite token, and a crawled invite URL is an invite sitting in an index.
 *
 * /staff is the internal portal, /dashboard is somebody's own, and
 * /account is the path /dashboard used to live at. Both are gated server side and noindex anyway, but there is no
 * reason to spend crawl budget on pages that only ever render for one
 * signed in person.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/sign-in",
        "/sign-up",
        "/join",
        "/staff",
        "/dashboard",
        "/account",
        "/zine",
      ],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
