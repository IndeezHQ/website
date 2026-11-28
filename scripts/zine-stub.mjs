/*
 * A stand in for the backend's staff RPCs, so the newsroom can be worked on
 * and shown before they exist.
 *
 * Speaks just enough PostgREST to satisfy @supabase/supabase-js: is_staff,
 * the queue, and zine_set_status, which mutates in memory so the approve and
 * hide buttons visibly do something.
 *
 * It also reproduces one thing on purpose: zine_upsert_original has no
 * p_body parameter, so a call carrying one is refused the way PostgREST
 * refuses an unknown named argument. That keeps the website's fallback path
 * honest. Delete that branch when the backend adds the parameter.
 *
 *   node scripts/zine-stub.mjs
 *
 *   NEXT_PUBLIC_SUPABASE_URL=http://localhost:54400 \
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY=stub-key \
 *   npm run dev
 *
 * Then sign in at /staff/sign-in with anything: the stub accepts it. Delete
 * this file once the real RPCs are deployed; it exists to unblock a weekend,
 * not to become a second definition of the backend.
 */
import { createServer } from "node:http";

const ARTICLES = [
  {
    id: "a1",
    title: "Speedy Wunderground announce a tenth anniversary boxset",
    description:
      "The Dan Carey label marks ten years with a vinyl collection and a run of shows at the Windmill.",
    image_url: null,
    link: "https://thequietus.com/example-1",
    publisher: "The Quietus",
    author: "Jude Rogers",
    published_at: "2026-11-26T09:00:00Z",
    status: "approved",
  },
  {
    id: "a2",
    title: "Inside the week a Glasgow record shop became a label",
    description:
      "Monorail has been selling records for twenty years. Now it is putting them out.",
    image_url: null,
    link: "https://loudandquiet.com/example-2",
    publisher: "Loud And Quiet",
    author: "Sophie Walker",
    published_at: "2026-11-25T14:30:00Z",
    status: "approved",
  },
  {
    id: "a3",
    title: "The venues that survived, and what it cost them",
    description:
      "Grassroots rooms are closing at two a week. These ones did not.",
    image_url: null,
    link: "https://undertheradar.example/story",
    publisher: "Under The Radar",
    author: null,
    published_at: "2026-11-24T08:00:00Z",
    status: "pending",
  },
  {
    id: "a4",
    title: "A short history of the split seven inch",
    description: "Two bands, one record, no budget.",
    image_url: null,
    link: "https://example.press/split",
    publisher: "Bandcamp Daily",
    author: "A Writer",
    published_at: "2026-11-20T08:00:00Z",
    status: "featured",
  },
];

const ORIGINALS = new Map();

const SOURCES = [
  {
    id: "s1",
    name: "The Quietus",
    country: "UK",
    kind: "rss",
    feed_url: "https://thequietus.com/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 2 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s2",
    name: "Loud And Quiet",
    country: "UK",
    kind: "rss",
    feed_url: "https://loudandquiet.com/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 5 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s3",
    name: "Under The Radar",
    country: "US",
    kind: "manual",
    feed_url: null,
    enabled: false,
    auto_approve: false,
    last_fetched_at: null,
    last_status: "blocked",
    last_error: "403 from the publisher. Automated fetch is refused.",
  },
  {
    id: "s4",
    name: "Bandcamp Daily",
    country: "US",
    kind: "rss",
    feed_url: "https://daily.bandcamp.com/feed",
    enabled: true,
    auto_approve: false,
    last_fetched_at: new Date(Date.now() - 26 * 3600e3).toISOString(),
    last_status: "error",
    last_error: "Timed out after 30s",
  },
];

const json = (res, code, body) => {
  res.writeHead(code, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
  });
  res.end(JSON.stringify(body));
};

createServer((req, res) => {
  const url = new URL(req.url, "http://x");

  if (url.pathname === "/rest/v1/rpc/is_staff") return json(res, 200, true);
  if (url.pathname === "/rest/v1/rpc/zine_list_queue") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    return req.on("end", () => {
      const { p_status, p_source_type } = JSON.parse(raw || "{}");
      const rows = [...ARTICLES, ...ORIGINALS.values()].filter(
        (a) =>
          (p_status == null || a.status === p_status) &&
          (p_source_type == null || a.source_type === p_source_type)
      );
      json(res, 200, rows);
    });
  }

  if (url.pathname === "/rest/v1/rpc/zine_list_sources") {
    return json(res, 200, SOURCES);
  }

  if (url.pathname === "/rest/v1/rpc/zine_source_set_enabled") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    return req.on("end", () => {
      const { p_source_id, p_enabled } = JSON.parse(raw || "{}");
      const row = SOURCES.find((x) => x.id === p_source_id);
      if (row) row.enabled = p_enabled;
      console.log(`  zine_source_set_enabled(${p_source_id}, ${p_enabled})`);
      json(res, 200, null);
    });
  }

  if (url.pathname === "/rest/v1/rpc/zine_source_upsert") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    return req.on("end", () => {
      const a = JSON.parse(raw || "{}");
      if (a.p_source_id) {
        const row = SOURCES.find((x) => x.id === a.p_source_id);
        if (!row) return json(res, 400, { message: "source_not_found" });
        if ("p_auto_approve" in a) row.auto_approve = a.p_auto_approve;
        console.log(`  zine_source_upsert(${a.p_source_id}) updated`);
      } else {
        SOURCES.push({
          id: `s${SOURCES.length + 1}`,
          name: a.p_name,
          country: a.p_country ?? null,
          kind: a.p_kind ?? "rss",
          feed_url: a.p_feed_url ?? null,
          enabled: a.p_enabled ?? true,
          auto_approve: a.p_auto_approve ?? false,
          last_fetched_at: null,
          last_status: null,
          last_error: null,
        });
        console.log(`  zine_source_upsert created ${a.p_name}`);
      }
      json(res, 200, null);
    });
  }

  if (url.pathname === "/rest/v1/rpc/app_stats") {
    const all = [...ARTICLES, ...ORIGINALS.values()];
    const n = (s) => all.filter((a) => a.status === s).length;
    return json(res, 200, {
      zine: {
        pending: n("pending"),
        approved: n("approved"),
        featured: n("featured"),
        hidden: n("hidden"),
      },
    });
  }
  // Originals: publish writes here, and /zine/<slug> reads it straight back.
  if (url.pathname === "/rest/v1/rpc/zine_upsert_original") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    return req.on("end", () => {
      const a = JSON.parse(raw || "{}");

      /*
       * The real zine_upsert_original takes no p_body. PostgREST matches
       * named arguments, so an unknown one fails to resolve the function
       * rather than being ignored. Reproduced here so the website's
       * fallback path is actually exercised. Delete this branch when the
       * backend adds the parameter.
       */
      if ("p_body" in a) {
        return json(res, 404, {
          code: "PGRST202",
          message: "Could not find the function public.zine_upsert_original",
        });
      }

      ORIGINALS.set(a.p_slug, {
        id: a.p_id,
        slug: a.p_slug,
        title: a.p_title,
        description: a.p_description,
        image_url: a.p_image_url,
        author: a.p_author,
        body: a.p_body,
        published_at: new Date().toISOString(),
        status: a.p_status,
        source_type: "original",
        link: a.p_link,
      });
      console.log(`  published /zine/${a.p_slug}`);
      json(res, 200, null);
    });
  }

  // The public table read behind /zine/<slug>.
  if (url.pathname === "/rest/v1/zine_articles") {
    const want = (url.searchParams.get("slug") || "").replace(/^eq\./, "");
    const row = ORIGINALS.get(want);
    const all = [...ORIGINALS.values()];
    return json(res, 200, want ? (row ? [row] : []) : all);
  }

  if (url.pathname === "/rest/v1/rpc/zine_set_status") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    return req.on("end", () => {
      const { p_article_id, p_status, p_reason } = JSON.parse(raw || "{}");
      const row =
        ARTICLES.find((a) => a.id === p_article_id) ??
        [...ORIGINALS.values()].find((a) => a.id === p_article_id);
      if (row) row.status = p_status;
      // The real RPC writes this to admin_action_log.reason.
      console.log(
        `  zine_set_status(${p_article_id}, ${p_status})` +
          (p_reason ? ` reason: ${p_reason}` : "")
      );
      json(res, 200, null);
    });
  }
  const USER = {
    id: "u-1",
    email: "staff@indeez.world",
    aud: "authenticated",
    role: "authenticated",
  };

  // Signed in user, so the gate has someone to check.
  if (url.pathname === "/auth/v1/user") return json(res, 200, USER);

  // Any email and password are accepted. This is a local stub.
  if (url.pathname === "/auth/v1/token") {
    return json(res, 200, {
      access_token: "stub-access-token",
      token_type: "bearer",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: "stub-refresh-token",
      user: USER,
    });
  }
  json(res, 404, { message: "stub: no route", code: "PGRST202" });
}).listen(54400, () => console.log("zine stub on 54400"));
