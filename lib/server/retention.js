import { TAGS, invalidate } from "./cache";
import { query } from "./db";
import { NEWS_RETENTION_DAYS, deleteImagesQuietly } from "./news";
import { VIDEO_RETENTION_DAYS } from "./video";

// Deletes everything past its lifetime:
//   news (and its image in R2)    after NEWS_RETENTION_DAYS (7) from createdAt
//   videos (and custom thumbnail) after VIDEO_RETENTION_DAYS (2) from published
//   expired reset codes, refresh tokens and rate-limit counters
//
// Three layers make sure nothing outlives its week:
//   1. Every read already hides news older than 7 days (lib/server/news.js).
//   2. This cleanup runs from the daily Vercel cron (/api/cron/cleanup) and,
//      at most once an hour, after public news/video requests (runCleanupIfDue).
//   3. R2 lifecycle rules delete news-images/ and video-thumbnails/ objects
//      after 7 days even if a cleanup is ever missed (docs/SETUP.md).
//
// Safe to run any number of times, from any number of instances.

export async function runCleanup() {
  const expiredNews = await query(
    `DELETE FROM news WHERE "createdAt" <= now() - make_interval(days => $1) RETURNING image`,
    [NEWS_RETENTION_DAYS]
  );
  const expiredVideos = await query(
    `DELETE FROM videos WHERE published < now() - make_interval(days => $1) RETURNING thumbnail`,
    [VIDEO_RETENTION_DAYS]
  );
  await query("DELETE FROM password_reset_codes WHERE expires_at < now()");
  await query("DELETE FROM refresh_tokens WHERE expires_at < now()");
  await query("DELETE FROM auth_rate_limits WHERE window_start < now() - interval '1 day'");

  if (expiredNews.length) invalidate(TAGS.news);
  if (expiredVideos.length) invalidate(TAGS.videos);

  // Rows first, files second: if R2 is briefly unreachable the files are only
  // orphans, which the bucket lifecycle rule removes.
  await deleteImagesQuietly([
    ...expiredNews.map((row) => row.image),
    ...expiredVideos.map((row) => row.thumbnail),
  ]);

  return { news: expiredNews.length, videos: expiredVideos.length };
}

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
let lastRunAt = 0;

/** Runs the cleanup if this instance has not run it in the last hour. Never throws. */
export async function runCleanupIfDue() {
  const now = Date.now();
  if (now - lastRunAt < CLEANUP_INTERVAL_MS) return;
  lastRunAt = now;
  try {
    await runCleanup();
  } catch (error) {
    lastRunAt = now - CLEANUP_INTERVAL_MS + 5 * 60 * 1000; // retry in ~5 minutes
    console.error("Scheduled cleanup failed:", error?.message || error);
  }
}
