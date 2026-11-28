/*
 * A stand in for the backend's staff RPCs, so the newsroom can be worked on
 * and shown before they exist.
 *
 * Speaks just enough PostgREST to satisfy @supabase/supabase-js: is_staff,
 * the queue, and zine_set_status, which mutates in memory so the approve and
 * hide buttons visibly do something.
 *
 * It follows the real RPCs' two "omitted means leave alone" rules for
 * p_body and p_byline, so editing can be exercised properly.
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
    link: "https://example.press/1",
    publisher: "Exclaim!",
    source_type: "feed",
    source_id: "s1",
    source_name: "Exclaim!",
    guid: "g-1",
    slug: null,
    published_at: "2026-11-26T09:00:00Z",
    created_at: "2026-11-26T09:05:00Z",
    status: "approved",
  },
  {
    id: "a2",
    title: "Inside the week a Glasgow record shop became a label",
    description:
      "Monorail has been selling records for twenty years. Now it is putting them out.",
    image_url: null,
    link: "https://example.press/2",
    publisher: "The Line of Best Fit",
    source_type: "feed",
    source_id: "s2",
    source_name: "The Line of Best Fit",
    guid: "g-2",
    slug: null,
    published_at: "2026-11-26T09:00:00Z",
    created_at: "2026-11-26T09:05:00Z",
    status: "approved",
  },
  {
    id: "a3",
    title: "The venues that survived, and what it cost them",
    description:
      "Grassroots rooms are closing at two a week. These ones did not.",
    image_url: null,
    link: "https://example.press/3",
    publisher: "Post-Trash",
    source_type: "feed",
    source_id: "s3",
    source_name: "Post-Trash",
    guid: "g-3",
    slug: null,
    published_at: "2026-11-25T09:00:00Z",
    created_at: "2026-11-25T09:05:00Z",
    status: "approved",
  },
  {
    id: "a4",
    title: "A short history of the split seven inch",
    description: "Two bands, one record, no budget.",
    image_url: null,
    link: "https://example.press/4",
    publisher: "Indie Is Not a Genre",
    source_type: "feed",
    source_id: "s4",
    source_name: "Indie Is Not a Genre",
    guid: "g-4",
    slug: null,
    published_at: "2026-11-25T09:00:00Z",
    created_at: "2026-11-25T09:05:00Z",
    status: "featured",
  },
  {
    id: "a5",
    title: "Why every DIY band is suddenly releasing on cassette",
    description:
      "Cheap to press, quick to turn around, and people actually keep them.",
    image_url: null,
    link: "https://example.press/5",
    publisher: "God Is in the TV",
    source_type: "feed",
    source_id: "s5",
    source_name: "God Is in the TV",
    guid: "g-5",
    slug: null,
    published_at: "2026-11-24T09:00:00Z",
    created_at: "2026-11-24T09:05:00Z",
    status: "approved",
  },
  {
    id: "a6",
    title: "The rise of the one person label",
    description: "Running a roster from a bedroom, and whether it scales.",
    image_url: null,
    link: "https://example.press/6",
    publisher: "When the Horn Blows",
    source_type: "feed",
    source_id: "s6",
    source_name: "When the Horn Blows",
    guid: "g-6",
    slug: null,
    published_at: "2026-11-24T09:00:00Z",
    created_at: "2026-11-24T09:05:00Z",
    status: "approved",
  },
  {
    id: "a7",
    title: "Nine bands worth driving to a different town for",
    description: "A list that is mostly pubs.",
    image_url: null,
    link: "https://example.press/7",
    publisher: "Beats Per Minute",
    source_type: "feed",
    source_id: "s7",
    source_name: "Beats Per Minute",
    guid: "g-7",
    slug: null,
    published_at: "2026-11-23T09:00:00Z",
    created_at: "2026-11-23T09:05:00Z",
    status: "approved",
  },
  {
    id: "a8",
    title: "What happened when a town lost its only venue",
    description: "Eighteen months on, nobody has opened another.",
    image_url: null,
    link: "https://example.press/8",
    publisher: "Backseat Mafia",
    source_type: "feed",
    source_id: "s8",
    source_name: "Backseat Mafia",
    guid: "g-8",
    slug: null,
    published_at: "2026-11-23T09:00:00Z",
    created_at: "2026-11-23T09:05:00Z",
    status: "approved",
  },
  {
    id: "a9",
    title: "The quiet return of the album sleeve note",
    description: "Artists are writing again, and it is not for the algorithm.",
    image_url: null,
    link: "https://example.press/9",
    publisher: "Under the Radar",
    source_type: "feed",
    source_id: "s9",
    source_name: "Under the Radar",
    guid: "g-9",
    slug: null,
    published_at: "2026-11-22T09:00:00Z",
    created_at: "2026-11-22T09:05:00Z",
    status: "approved",
  },
  {
    id: "a10",
    title: "Touring maths in 2026, in actual numbers",
    description: "A four piece, a transit van, and eleven dates.",
    image_url: null,
    link: "https://example.press/10",
    publisher: "Exclaim!",
    source_type: "feed",
    source_id: "s1",
    source_name: "Exclaim!",
    guid: "g-10",
    slug: null,
    published_at: "2026-11-22T09:00:00Z",
    created_at: "2026-11-22T09:05:00Z",
    status: "approved",
  },
  {
    id: "a11",
    title: "The producers working for a share instead of a fee",
    description: "Spec work, or the fairest deal in the room?",
    image_url: null,
    link: "https://example.press/11",
    publisher: "The Line of Best Fit",
    source_type: "feed",
    source_id: "s2",
    source_name: "The Line of Best Fit",
    guid: "g-11",
    slug: null,
    published_at: "2026-11-21T09:00:00Z",
    created_at: "2026-11-21T09:05:00Z",
    status: "approved",
  },
  {
    id: "a12",
    title: "A record store that only stocks local artists",
    description: "Six months in, and the shelves are full.",
    image_url: null,
    link: "https://example.press/12",
    publisher: "Post-Trash",
    source_type: "feed",
    source_id: "s3",
    source_name: "Post-Trash",
    guid: "g-12",
    slug: null,
    published_at: "2026-11-21T09:00:00Z",
    created_at: "2026-11-21T09:05:00Z",
    status: "featured",
  },
  {
    id: "a13",
    title: "Nobody can agree what counts as independent any more",
    description: "Three labels, three answers, one argument.",
    image_url: null,
    link: "https://example.press/13",
    publisher: "Indie Is Not a Genre",
    source_type: "feed",
    source_id: "s4",
    source_name: "Indie Is Not a Genre",
    guid: "g-13",
    slug: null,
    published_at: "2026-11-20T09:00:00Z",
    created_at: "2026-11-20T09:05:00Z",
    status: "approved",
  },
  {
    id: "a14",
    title: "The gig that sold out before it was announced",
    description: "Word of mouth still works, just faster.",
    image_url: null,
    link: "https://example.press/14",
    publisher: "God Is in the TV",
    source_type: "feed",
    source_id: "s5",
    source_name: "God Is in the TV",
    guid: "g-14",
    slug: null,
    published_at: "2026-11-20T09:00:00Z",
    created_at: "2026-11-20T09:05:00Z",
    status: "approved",
  },
  {
    id: "a15",
    title: "Rehearsal rooms are the next thing to go",
    description: "Rent, rates, and a city that wants flats instead.",
    image_url: null,
    link: "https://example.press/15",
    publisher: "When the Horn Blows",
    source_type: "feed",
    source_id: "s6",
    source_name: "When the Horn Blows",
    guid: "g-15",
    slug: null,
    published_at: "2026-11-19T09:00:00Z",
    created_at: "2026-11-19T09:05:00Z",
    status: "pending",
  },
  {
    id: "a16",
    title: "Why a band would turn down a sync deal",
    description: "Thirty grand, and they said no. Here is why.",
    image_url: null,
    link: "https://example.press/16",
    publisher: "Beats Per Minute",
    source_type: "feed",
    source_id: "s7",
    source_name: "Beats Per Minute",
    guid: "g-16",
    slug: null,
    published_at: "2026-11-19T09:00:00Z",
    created_at: "2026-11-19T09:05:00Z",
    status: "pending",
  },
  {
    id: "a17",
    title: "The scene report nobody asked for: Hull",
    description: "Four venues, two labels, and a lot of goodwill.",
    image_url: null,
    link: "https://example.press/17",
    publisher: "Backseat Mafia",
    source_type: "feed",
    source_id: "s8",
    source_name: "Backseat Mafia",
    guid: "g-17",
    slug: null,
    published_at: "2026-11-18T09:00:00Z",
    created_at: "2026-11-18T09:05:00Z",
    status: "approved",
  },
  {
    id: "a18",
    title: "Vinyl lead times are finally coming down",
    description: "From eleven months to fourteen weeks.",
    image_url: null,
    link: "https://example.press/18",
    publisher: "Under the Radar",
    source_type: "feed",
    source_id: "s9",
    source_name: "Under the Radar",
    guid: "g-18",
    slug: null,
    published_at: "2026-11-18T09:00:00Z",
    created_at: "2026-11-18T09:05:00Z",
    status: "approved",
  },
];

const ORIGINALS = new Map();

const SOURCES = [
  {
    id: "s1",
    name: "Exclaim!",
    country: "Canada",
    kind: "rss",
    feed_url: "https://exclaim.ca/rss",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 1 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s2",
    name: "The Line of Best Fit",
    country: "UK",
    kind: "rss",
    feed_url: "https://thelineofbestfit.com/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 1 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s3",
    name: "Post-Trash",
    country: "USA",
    kind: "rss",
    feed_url: "https://post-trash.com/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 2 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s4",
    name: "Indie Is Not a Genre",
    country: "UK",
    kind: "rss",
    feed_url: "https://indieisnotagenre.com/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 2 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s5",
    name: "God Is in the TV",
    country: "UK",
    kind: "rss",
    feed_url: "https://godisinthetvzine.co.uk/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 3 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s6",
    name: "When the Horn Blows",
    country: "UK",
    kind: "rss",
    feed_url: "https://whenthehornblows.com/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 3 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s7",
    name: "Beats Per Minute",
    country: "Intl",
    kind: "rss",
    feed_url: "https://beatsperminute.com/feed",
    enabled: true,
    auto_approve: false,
    last_fetched_at: new Date(Date.now() - 4 * 3600e3).toISOString(),
    last_status: "ok",
    last_error: null,
  },
  {
    id: "s8",
    name: "Backseat Mafia",
    country: "UK/AU",
    kind: "rss",
    feed_url: "https://backseatmafia.com/feed",
    enabled: true,
    auto_approve: true,
    last_fetched_at: new Date(Date.now() - 26 * 3600e3).toISOString(),
    last_status: "error",
    last_error: "Timed out after 30s",
  },
  {
    id: "s9",
    name: "Under the Radar",
    country: "USA",
    kind: "manual",
    feed_url: null,
    enabled: false,
    auto_approve: false,
    last_fetched_at: null,
    last_status: "blocked",
    last_error: "403 from the publisher. Automated fetch is refused.",
  },
];

/*
 * The browser calls this from localhost:3000, which is a different origin,
 * and supabase-js sends apikey and authorization headers. That makes every
 * request a preflighted one, so without an OPTIONS handler the browser
 * refuses before it ever sends the real call and the page says only
 * "Failed to fetch". curl does not preflight, which is why this was
 * invisible until someone opened it in a browser.
 */
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "access-control-allow-headers":
    "authorization, apikey, content-type, x-client-info, accept, accept-profile, content-profile, prefer, range",
  "access-control-expose-headers": "content-range",
  "access-control-max-age": "86400",
};

const json = (res, code, body) => {
  res.writeHead(code, { "content-type": "application/json", ...CORS });
  res.end(JSON.stringify(body));
};

createServer((req, res) => {
  const url = new URL(req.url, "http://x");

  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    return res.end();
  }

  if (url.pathname === "/rest/v1/rpc/is_staff") return json(res, 200, true);
  if (url.pathname === "/rest/v1/rpc/zine_list_queue") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    return req.on("end", () => {
      const { p_status, p_statuses, p_source_type } = JSON.parse(raw || "{}");
      // p_statuses wins when given, as the real RPC does.
      const wanted = p_statuses?.length
        ? p_statuses
        : p_status == null
          ? null
          : [p_status];
      const rows = [...ARTICLES, ...ORIGINALS.values()].filter(
        (a) =>
          (wanted == null || wanted.includes(a.status)) &&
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
       * p_body and p_byline are "not supplied" when omitted, never "clear
       * it": an edit saved from a form that never loaded the body must not
       * empty the article, and a sub fixing a typo must not take the byline.
       */
      const existing = ORIGINALS.get(a.p_slug);

      const slug = a.p_slug;
      ORIGINALS.set(slug, {
        id: a.p_article_id ?? existing?.id ?? `o${ORIGINALS.size + 1}`,
        slug,
        title: a.p_title ?? existing?.title,
        description: a.p_description ?? null,
        image_url: a.p_image_url ?? null,
        // Omitted means "leave alone", never "clear it".
        body: a.p_body?.trim() || existing?.body || "",
        publisher: a.p_byline?.trim() || existing?.publisher || "Staff Writer",
        published_at: existing?.published_at ?? new Date().toISOString(),
        created_at: existing?.created_at ?? new Date().toISOString(),
        status: a.p_status ?? existing?.status ?? "approved",
        source_type: "original",
        link: a.p_link ?? `https://indeez.world/zine/${slug}`,
        source_id: null,
        source_name: null,
        guid: null,
      });
      console.log(
        `  zine_upsert_original /zine/${slug}` +
          (existing ? " (edit)" : " (new)")
      );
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
