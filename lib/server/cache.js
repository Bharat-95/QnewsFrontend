import { createHash } from "node:crypto";
import { revalidateTag, unstable_cache } from "next/cache";

// Two cache layers sit in front of the database for public reads:
//
// 1. CDN (PUBLIC_CACHE_HEADERS): Vercel's edge serves the same URL to everyone for
//    10 minutes, then keeps serving the stale copy for 10 more while one background
//    request refreshes it. Most traffic never reaches our code at all.
//
// 2. Data cache (cachedRead): when a request does reach our code, query results come
//    from Next.js's server-side data cache, shared by every server instance.
//    - Entries stay valid until the data changes: every write calls invalidate()
//      for the affected tags, so the next read gets fresh rows straight away.
//    - After REVALIDATE_SECONDS an entry is refreshed in the background while the
//      old copy is still served, so a visitor never waits for a sleeping database
//      to wake up, and if the refresh fails the old copy keeps being served.
//    Result: the database is touched only after a write or about once an hour,
//    which lets Neon stay scaled to zero (and within the free plan) most of the day.

export const CDN_CACHE_SECONDS = 600;

export const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": `public, s-maxage=${CDN_CACHE_SECONDS}, stale-while-revalidate=${CDN_CACHE_SECONDS}`,
};

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export const REVALIDATE_SECONDS = 60 * 60;

// Bump when the shape of cached results changes (for example a column is added
// to a list query). Cached entries survive deploys, so without this an old
// shape can be served for up to REVALIDATE_SECONDS after a release.
const CACHE_VERSION = "v3";

export const TAGS = {
  news: "news", // every news entry
  newsList: "news-list", // list endpoints
  newsItem: (newsId) => `news:${newsId}`, // one article
  videos: "videos",
  papers: "papers",
};

/**
 * Wraps a read so its result is served from the data cache.
 * `key` must identify the query and its arguments; the result must be JSON-safe.
 */
export function cachedRead(fn, key, { tags, revalidate = REVALIDATE_SECONDS }) {
  // Normalized to plain JSON so a fresh result (Date objects) and a cached one
  // (ISO strings) look identical to the caller.
  const load = async () => toJson(await fn());
  return unstable_cache(load, [CACHE_VERSION, databaseNamespace(), ...key], { tags, revalidate })();
}

// Cache entries are keyed by database (host + name, never the password), so
// pointing DATABASE_URL at another database or Neon branch can never serve
// rows cached from the previous one.
let namespace = null;
function databaseNamespace() {
  if (!namespace) {
    try {
      const url = new URL(process.env.DATABASE_URL || "");
      namespace = createHash("sha256").update(`${url.hostname}${url.pathname}`).digest("hex").slice(0, 12);
    } catch {
      namespace = "no-db";
    }
  }
  return namespace;
}

/** Converts rows to plain JSON values (Dates become ISO strings). */
export function toJson(value) {
  return value === undefined ? null : JSON.parse(JSON.stringify(value));
}

/** Expires the given tags immediately, so the next read goes to the database. */
export function invalidate(...tags) {
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch (error) {
      // Outside a request (scripts/tests) there is no cache to clear.
      console.warn(`Cache invalidation skipped for "${tag}":`, error?.message || error);
    }
  }
}
