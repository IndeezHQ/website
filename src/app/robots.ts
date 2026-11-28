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
 * /staff is the internal portal. It is gated server side and every page is
 * noindex anyway, but there is no reason to spend crawl budget discovering
 * a door nobody outside the team should be trying.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/sign-in", "/sign-up", "/join", "/staff"],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
