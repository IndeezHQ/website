import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Development only: proxy the Zine stub through this origin.
   *
   * Pointing the browser straight at the stub on another port made every
   * Supabase call cross origin, which means a preflight, which means it can
   * be refused by a browser extension or a local network policy before it is
   * ever sent. The failure looks like "Failed to fetch" with provisional
   * headers and nothing transferred, which says nothing useful.
   *
   * Served from the same origin there is no preflight and nothing for an
   * extension to treat as a third party request.
   *
   *   node scripts/zine-stub.mjs
   *   ZINE_STUB_URL=http://localhost:54400 \
   *   NEXT_PUBLIC_SUPABASE_URL=http://localhost:3000/zine-stub npm run dev
   *
   * Exists only when ZINE_STUB_URL is set, so it cannot appear in a
   * deployment that has never heard of it.
   */
  async rewrites() {
    const stub = process.env.ZINE_STUB_URL;
    if (!stub) return [];
    return [{ source: "/zine-stub/:path*", destination: `${stub}/:path*` }];
  },

  async redirects() {
    /*
     * The site this replaces was a Google Site whose pages lived at
     * /home, /privacy-policy, /terms-conditions and /child-safety-standards.
     * Those paths are cited in app-store listings and in the apps themselves,
     * so they redirect rather than 404 once indeez.world points here.
     */
    return [
      { source: "/home", destination: "/", permanent: true },
      { source: "/privacy-policy", destination: "/privacy", permanent: true },
      { source: "/terms-conditions", destination: "/terms", permanent: true },
      {
        source: "/child-safety-standards",
        destination: "/child-safety",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
