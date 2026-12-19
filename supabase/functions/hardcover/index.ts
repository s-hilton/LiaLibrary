// Looks books up on Hardcover (https://hardcover.app), the reader-built catalogue with the best
// coverage of indie and upcoming romance and fantasy. Called by the app (lib/hardcover.ts); the
// Hardcover key stays here, in the HARDCOVER_API_KEY secret, and is never sent to the app.
//
// POST JSON, one of:
//   { "action": "search", "q": "bloom and blood eva chase", "limit": 20 }  → { "books": [Book] }
//   { "action": "covers", "goodreads_ids": ["58613451", ...] }             → { "covers": { "58613451": "https://…" } }
//   { "action": "book", "id": 2638553 }                                    → { "book": Book | null }
//   { "action": "releases", "goodreads_ids": ["58613451", ...] }           → { "releases": { "58613451": "2027-03-04" } }
//   { "action": "series", "goodreads_ids": ["58613451", ...] }             → { "series": { "58613451": { "name": "…", "position": 1 } } }
//     Only books Hardcover has in a series are listed.
//   { "action": "search_many", "queries": ["fourth wing yarros", ...] }     → { "results": [[Book], ...] }
//     Up to 20 searches in one request to Hardcover, so a whole library is looked up in a few
//     requests rather than hundreds (Hardcover allows about 60 a minute).
// Only reads from Hardcover; never changes anything on the Hardcover account.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const API = "https://api.hardcover.app/v1/graphql";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Book = {
  id: number;
  title: string;
  subtitle: string | null;
  authors: string[];
  release_date: string | null;
  release_year: number | null;
  pages: number | null;
  cover: string | null;
  description: string | null;
  rating: number | null;
  ratings_count: number;
  users_count: number;
  users_read_count: number;
  genres: string[];
  series: string | null;
  series_position: number | null;
};

// deno-lint-ignore no-explicit-any
type Any = any;

async function hardcover(key: string, query: string, variables: Record<string, unknown> = {}, timeoutMs = 10000): Promise<Any> {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // The secret may be stored with or without its "Bearer " prefix.
      authorization: key.startsWith("Bearer ") ? key : `Bearer ${key}`,
      "user-agent": "Lore reading app (Supabase edge function)",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status === 429) throw Object.assign(new Error("Hardcover asked us to slow down"), { status: 429 });
  if (!res.ok) throw Object.assign(new Error(`Hardcover answered ${res.status}`), { status: 502 });
  const body = await res.json();
  if (body.errors || body.error) throw Object.assign(new Error(JSON.stringify(body.errors ?? body.error).slice(0, 300)), { status: 502 });
  return body.data;
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v && Number.isFinite(Number(v)) ? Number(v) : null);

/** A search hit (Hardcover's search index document) as a Book. */
function fromSearch(doc: Any): Book {
  return {
    id: Number(doc.id),
    title: String(doc.title ?? ""),
    subtitle: str(doc.subtitle),
    authors: Array.isArray(doc.author_names) ? doc.author_names.slice(0, 5).map(String) : [],
    release_date: str(doc.release_date),
    release_year: num(doc.release_year),
    pages: num(doc.pages) || null,
    cover: str(doc.image?.url),
    description: str(doc.description),
    rating: num(doc.ratings_count) ? num(doc.rating) : null,
    ratings_count: num(doc.ratings_count) ?? 0,
    users_count: num(doc.users_count) ?? 0,
    users_read_count: num(doc.users_read_count) ?? 0,
    genres: Array.isArray(doc.genres) ? doc.genres.slice(0, 8).map(String) : [],
    series: str(doc.featured_series?.series?.name) ?? (Array.isArray(doc.series_names) ? str(doc.series_names[0]) : null),
    series_position: num(doc.featured_series?.position),
  };
}

const BOOK_FIELDS = `id title subtitle description rating ratings_count users_count users_read_count pages release_date release_year
  image { url } contributions(limit: 5) { author { name } } cached_tags
  book_series(limit: 1, order_by: {featured: desc}) { position series { name } }`;

/** A book from the books table as a Book. */
function fromBook(b: Any): Book {
  const genres = Array.isArray(b.cached_tags?.Genre) ? b.cached_tags.Genre.map((g: Any) => String(g.tag)).slice(0, 8) : [];
  return {
    id: Number(b.id),
    title: String(b.title ?? ""),
    subtitle: str(b.subtitle),
    authors: (b.contributions ?? []).map((c: Any) => str(c.author?.name)).filter(Boolean),
    release_date: str(b.release_date),
    release_year: num(b.release_year),
    pages: num(b.pages) || null,
    cover: str(b.image?.url),
    description: str(b.description),
    rating: num(b.ratings_count) ? num(b.rating) : null,
    ratings_count: num(b.ratings_count) ?? 0,
    users_count: num(b.users_count) ?? 0,
    users_read_count: num(b.users_read_count) ?? 0,
    genres,
    series: str(b.book_series?.[0]?.series?.name),
    series_position: num(b.book_series?.[0]?.position),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const key = Deno.env.get("HARDCOVER_API_KEY");
  if (!key) return json({ error: "Hardcover isn't set up yet (no HARDCOVER_API_KEY secret)." }, 503);

  let body: Any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Send JSON with an action." }, 400);
  }

  try {
    if (body?.action === "search") {
      const q = String(body.q ?? "").trim().slice(0, 200);
      if (!q) return json({ books: [] });
      const limit = Math.max(1, Math.min(25, Number(body.limit) || 20));
      const data = await hardcover(
        key,
        `query($q: String!, $n: Int!) { search(query: $q, query_type: "Book", per_page: $n, page: 1) { results } }`,
        { q, n: limit }
      );
      const hits: Any[] = data?.search?.results?.hits ?? [];
      return json({ books: hits.map((h) => fromSearch(h.document)).filter((b) => b.title) });
    }

    if (body?.action === "covers") {
      const ids = [...new Set((Array.isArray(body.goodreads_ids) ? body.goodreads_ids : []).map(String).filter((s: string) => /^\d{1,12}$/.test(s)))].slice(0, 500);
      if (!ids.length) return json({ covers: {} });
      // Goodreads is platform 1 on Hardcover. The book's own cover, else the mapped edition's.
      const data = await hardcover(
        key,
        `query($ids: [String!]) { book_mappings(where: {platform_id: {_eq: 1}, external_id: {_in: $ids}}, limit: 1000) {
          external_id book { image { url } } edition { image { url } } } }`,
        { ids }
      );
      const covers: Record<string, string> = {};
      for (const m of data?.book_mappings ?? []) {
        const url = str(m.book?.image?.url) ?? str(m.edition?.image?.url);
        if (url && !covers[m.external_id]) covers[m.external_id] = url;
      }
      return json({ covers });
    }

    if (body?.action === "releases") {
      const ids = [...new Set((Array.isArray(body.goodreads_ids) ? body.goodreads_ids : []).map(String).filter((s: string) => /^\d{1,12}$/.test(s)))].slice(0, 500);
      if (!ids.length) return json({ releases: {} });
      // The book's first release (its release_date), else just its year.
      const data = await hardcover(
        key,
        `query($ids: [String!]) { book_mappings(where: {platform_id: {_eq: 1}, external_id: {_in: $ids}}, limit: 1000) {
          external_id book { release_date release_year } } }`,
        { ids }
      );
      const releases: Record<string, string> = {};
      for (const m of data?.book_mappings ?? []) {
        const date = str(m.book?.release_date) ?? (num(m.book?.release_year) ? String(num(m.book?.release_year)) : null);
        if (date && !releases[m.external_id]) releases[m.external_id] = date;
      }
      return json({ releases });
    }

    if (body?.action === "series") {
      const ids = [...new Set((Array.isArray(body.goodreads_ids) ? body.goodreads_ids : []).map(String).filter((s: string) => /^\d{1,12}$/.test(s)))].slice(0, 500);
      if (!ids.length) return json({ series: {} });
      // The book's featured series (the main one, when it's in several) and its place there.
      const data = await hardcover(
        key,
        `query($ids: [String!]) { book_mappings(where: {platform_id: {_eq: 1}, external_id: {_in: $ids}}, limit: 1000) {
          external_id book { book_series(limit: 1, order_by: {featured: desc}) { position series { name } } } } }`,
        { ids }
      );
      const series: Record<string, { name: string; position: number | null }> = {};
      for (const m of data?.book_mappings ?? []) {
        const name = str(m.book?.book_series?.[0]?.series?.name);
        if (name && !series[m.external_id]) series[m.external_id] = { name, position: num(m.book?.book_series?.[0]?.position) };
      }
      return json({ series });
    }

    if (body?.action === "search_many") {
      const queries: string[] = (Array.isArray(body.queries) ? body.queries : []).slice(0, 20).map((q: unknown) => String(q ?? "").trim().slice(0, 200));
      if (!queries.some(Boolean)) return json({ results: queries.map(() => []) });
      // One GraphQL request, one aliased search per query.
      const vars: Record<string, unknown> = {};
      const parts = queries.flatMap((q, i) => {
        if (!q) return [];
        vars[`q${i}`] = q;
        return [`s${i}: search(query: $q${i}, query_type: "Book", per_page: 5, page: 1) { results }`];
      });
      const decl = Object.keys(vars).map((k) => `$${k}: String!`).join(", ");
      const data = await hardcover(key, `query(${decl}) { ${parts.join(" ")} }`, vars, 25000);
      const results = queries.map((_, i) => ((data?.[`s${i}`]?.results?.hits ?? []) as Any[]).map((h) => fromSearch(h.document)).filter((b) => b.title));
      return json({ results });
    }

    if (body?.action === "book") {
      const id = Number(body.id);
      if (!Number.isInteger(id) || id <= 0) return json({ error: "Send a book id." }, 400);
      const data = await hardcover(key, `query($id: Int!) { books_by_pk(id: $id) { ${BOOK_FIELDS} } }`, { id });
      return json({ book: data?.books_by_pk ? fromBook(data.books_by_pk) : null });
    }

    return json({ error: "Unknown action. Use search, search_many, covers, releases, series or book." }, 400);
  } catch (e) {
    const status = (e as { status?: number }).status ?? 502;
    console.error("hardcover:", (e as Error).message);
    return json({ error: status === 429 ? "Hardcover is busy; try again in a minute." : "Hardcover couldn't be reached." }, status);
  }
});
