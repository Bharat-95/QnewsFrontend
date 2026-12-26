import { TAGS, cachedRead, invalidate, toJson } from "./cache";
import { buildSet, query, read } from "./db";
import { deleteFilesByUrl, uploadFile } from "./storage";

// News is kept for NEWS_RETENTION_DAYS (default 7). Older rows are never returned
// by any read below, and lib/server/retention.js deletes them with their images.
export const NEWS_RETENTION_DAYS = (() => {
  const days = Number(process.env.NEWS_RETENTION_DAYS || 7);
  return Number.isInteger(days) && days > 0 && days <= 7 ? days : 7;
})();

const RETENTION_MS = NEWS_RETENTION_DAYS * 24 * 60 * 60 * 1000;
const VISIBLE_SQL = `"createdAt" > now() - make_interval(days => ${NEWS_RETENTION_DAYS})`;

/** True while an article is inside the retention window (also re-checked on cached rows). */
export function isVisible(row) {
  const created = new Date(row?.createdAt).getTime();
  return Number.isFinite(created) && created > Date.now() - RETENTION_MS;
}

const onlyVisible = (rows) => (rows || []).filter(isVisible);

export function toSlug(text = "") {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120);
}

// Columns needed by the news cards on list pages. Leaves out the heavy
// comments/likedBy JSON so list reads stay small.
const NEWS_LIST_SQL_COLUMNS =
  '"newsId", "headlineEn", "headlineTe", "newsEn", "newsTe", image, category, status, "createdAt", likes, "employeeId", reporter';

const NEWS_LIST_ORDERS = {
  latest: '"createdAt" DESC',
  likes: 'likes DESC NULLS LAST, "createdAt" DESC',
};

export const NEWS_LIST_MAX_LIMIT = 100;

// Fields staff may change with PUT /api/newsEn/:id. likes, likedBy, comments and
// createdAt are excluded: the approve page sends back its whole (possibly stale)
// copy of the article, which must not wipe out likes or comments added meanwhile,
// and nobody can extend an article's lifetime by editing createdAt.
const EDITABLE_COLUMNS = ["headlineEn", "headlineTe", "newsEn", "newsTe", "image", "category", "status", "slug", "employeeId"];

// ---------------------------------------------------------------- reads

async function queryNewsList({ category, status, sort, limit }) {
  const params = [];
  const where = [VISIBLE_SQL];
  if (category?.length) {
    params.push(category);
    where.push(`category = ANY($${params.length}::text[])`);
  }
  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  params.push(limit);
  return read(
    `SELECT ${NEWS_LIST_SQL_COLUMNS} FROM news WHERE ${where.join(" AND ")}
     ORDER BY ${NEWS_LIST_ORDERS[sort] || NEWS_LIST_ORDERS.latest} LIMIT $${params.length}`,
    params
  );
}

/** Filtered, limited list with card columns only (public list pages). */
export async function getNewsList({ category, status, sort = "latest", limit = 50 } = {}) {
  // One category or a comma-separated list (a category plus its older names).
  const categories = String(category || "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 10);
  const options = {
    category: categories.length ? categories : null,
    status: status || null,
    sort: NEWS_LIST_ORDERS[sort] ? sort : "latest",
    limit: Math.min(Math.max(Number(limit) || 50, 1), NEWS_LIST_MAX_LIMIT),
  };
  const rows = await cachedRead(() => queryNewsList(options), ["news-list", JSON.stringify(options)], {
    tags: [TAGS.news, TAGS.newsList],
  });
  return onlyVisible(rows);
}

/** Every visible article with all columns, newest first. `fresh` skips the cache (admin pages). */
export async function getAllNews({ fresh = false } = {}) {
  const load = () => read(`SELECT * FROM news WHERE ${VISIBLE_SQL} ORDER BY "createdAt" DESC`);
  const rows = fresh ? toJson(await load()) : await cachedRead(load, ["news-all"], { tags: [TAGS.news, TAGS.newsList] });
  return onlyVisible(rows);
}

/** One article straight from the database (used before writes). */
export async function fetchNewsById(newsId) {
  const rows = await read(`SELECT * FROM news WHERE "newsId" = $1 AND ${VISIBLE_SQL}`, [String(newsId)]);
  return rows[0] || null;
}

/** One article, served from the cache. */
export async function getNewsById(newsId) {
  const id = String(newsId);
  const row = await cachedRead(() => fetchNewsById(id), ["news-item", id], {
    tags: [TAGS.news, TAGS.newsItem(id)],
  });
  return row && isVisible(row) ? row : null;
}

/** Up to 20 approved articles from the same category. */
export async function getRelatedNews(newsId) {
  const current = await getNewsById(newsId);
  if (!current) return [];
  const id = String(newsId);
  const rows = await cachedRead(
    () =>
      read(
        `SELECT * FROM news
         WHERE category = $1 AND "newsId" <> $2 AND status = 'Approved' AND ${VISIBLE_SQL}
         ORDER BY "createdAt" DESC LIMIT 20`,
        [current.category, id]
      ),
    ["news-related", id, current.category],
    { tags: [TAGS.news, TAGS.newsList] }
  );
  return onlyVisible(rows);
}

// ---------------------------------------------------------------- writes

export async function saveNewsImage(file) {
  if (!file) return null;
  return uploadFile(file, "news-images");
}

export async function createNews(fields) {
  const rows = await query(
    // New stories are published straight away (auto-approve): no review step.
    `INSERT INTO news ("headlineEn", "headlineTe", "newsEn", "newsTe", category, "employeeId", image, slug, "staffId", reporter, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, 'Approved')
     RETURNING *`,
    [
      fields.headlineEn,
      fields.headlineTe,
      fields.newsEn,
      fields.newsTe,
      fields.category,
      fields.employeeId,
      fields.image || "",
      toSlug(fields.headlineEn),
      fields.staffId || null,
      fields.reporter ? JSON.stringify(fields.reporter) : null,
    ]
  );
  invalidate(TAGS.news);
  return toJson(rows[0]);
}

export async function updateNewsById(newsId, payload) {
  const patch = { ...payload };
  if (patch.headlineEn && !patch.slug) patch.slug = toSlug(patch.headlineEn);

  const { clause, values } = buildSet(patch, EDITABLE_COLUMNS, 2);
  if (!clause) return fetchNewsById(newsId);

  const rows = await query(
    `UPDATE news SET ${clause}, "updatedAt" = now() WHERE "newsId" = $1 RETURNING *`,
    [String(newsId), ...values]
  );
  invalidate(TAGS.news);
  return toJson(rows[0] || null);
}

/** Deletes articles and their images. Returns the number of articles deleted. */
export async function deleteNewsByIds(ids) {
  const list = [...new Set((ids || []).map(String))];
  if (list.length === 0) return 0;

  const rows = await query(`DELETE FROM news WHERE "newsId" = ANY($1::text[]) RETURNING image`, [list]);
  if (rows.length) invalidate(TAGS.news);
  await deleteImagesQuietly(rows.map((row) => row.image));
  return rows.length;
}

export async function deleteImagesQuietly(urls) {
  try {
    await deleteFilesByUrl(urls);
  } catch (error) {
    // The row is gone either way; the bucket's 7-day lifecycle rule removes leftovers.
    console.error("Failed to delete news images:", error?.message || error);
  }
}

// Likes and comments change one article only, so they expire just that
// article's cache entry. List pages pick the new like counts up within the hour.

// Returns the article after the change, or the unchanged article when the user
// had already liked it, or null when it does not exist.
async function updateAndReturn(newsId, updateSql, params) {
  const rows = await query(
    `WITH changed AS (${updateSql} RETURNING *)
     SELECT * FROM changed
     UNION ALL
     SELECT * FROM news WHERE "newsId" = $1 AND NOT EXISTS (SELECT 1 FROM changed)`,
    [String(newsId), ...params]
  );
  invalidate(TAGS.newsItem(String(newsId)));
  return toJson(rows[0] || null);
}

export function likeNews(newsId, userEmail) {
  return updateAndReturn(
    newsId,
    `UPDATE news SET likes = likes + 1, "likedBy" = "likedBy" || jsonb_build_array($2::text)
     WHERE "newsId" = $1 AND NOT ("likedBy" @> jsonb_build_array($2::text))`,
    [userEmail]
  );
}

export function unlikeNews(newsId, userEmail) {
  return updateAndReturn(
    newsId,
    `UPDATE news SET likes = GREATEST(likes - 1, 0), "likedBy" = "likedBy" - $2::text
     WHERE "newsId" = $1 AND "likedBy" @> jsonb_build_array($2::text)`,
    [userEmail]
  );
}

// Rewrites the comments array in one statement (row-locked), so two people
// commenting at the same moment can never overwrite each other.
function updateComments(newsId, caseExpression, params) {
  return updateAndReturn(
    newsId,
    `UPDATE news SET comments = COALESCE((
        SELECT jsonb_agg(${caseExpression} ORDER BY t.ord)
        FROM jsonb_array_elements(news.comments) WITH ORDINALITY AS t(c, ord)
      ), '[]'::jsonb)
     WHERE "newsId" = $1`,
    params
  );
}

export async function addComment(newsId, comment) {
  const rows = await query(
    `UPDATE news SET comments = comments || jsonb_build_array($2::jsonb) WHERE "newsId" = $1 RETURNING *`,
    [String(newsId), JSON.stringify(comment)]
  );
  invalidate(TAGS.newsItem(String(newsId)));
  return toJson(rows[0] || null);
}

export function likeComment(newsId, commentId, userEmail) {
  return updateComments(
    newsId,
    `CASE WHEN c->>'commentId' = $2 AND NOT (COALESCE(c->'likedBy', '[]'::jsonb) @> jsonb_build_array($3::text))
       THEN c || jsonb_build_object(
         'likes', COALESCE((c->>'likes')::int, 0) + 1,
         'likedBy', COALESCE(c->'likedBy', '[]'::jsonb) || jsonb_build_array($3::text))
       ELSE c END`,
    [String(commentId), userEmail]
  );
}

export function unlikeComment(newsId, commentId, userEmail) {
  return updateComments(
    newsId,
    `CASE WHEN c->>'commentId' = $2 AND COALESCE(c->'likedBy', '[]'::jsonb) @> jsonb_build_array($3::text)
       THEN c || jsonb_build_object(
         'likes', GREATEST(COALESCE((c->>'likes')::int, 0) - 1, 0),
         'likedBy', COALESCE(c->'likedBy', '[]'::jsonb) - $3::text)
       ELSE c END`,
    [String(commentId), userEmail]
  );
}

export function addReply(newsId, commentId, reply) {
  return updateComments(
    newsId,
    `CASE WHEN c->>'commentId' = $2
       THEN c || jsonb_build_object('replies', COALESCE(c->'replies', '[]'::jsonb) || jsonb_build_array($3::jsonb))
       ELSE c END`,
    [String(commentId), JSON.stringify(reply)]
  );
}

export function buildComment({ userEmail, firstName, lastName, comment }) {
  return {
    commentId: crypto.randomUUID(),
    userEmail,
    firstName,
    lastName,
    comment,
    likes: 0,
    likedBy: [],
    replies: [],
    createdAt: new Date().toISOString(),
  };
}

export function buildReply({ userEmail, firstName, lastName, reply }) {
  return {
    replyId: crypto.randomUUID(),
    userEmail,
    firstName,
    lastName,
    reply,
    createdAt: new Date().toISOString(),
  };
}
