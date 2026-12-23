import { TAGS, cachedRead, invalidate, toJson } from "./cache";
import { buildSet, query, read } from "./db";
import { deleteFilesByUrl, uploadFile } from "./storage";

// Videos older than this (by published date) are deleted by lib/server/retention.js.
// The YouTube feeds still list them, so the sync has to skip them too - otherwise
// every sync would re-insert what the cleanup just deleted.
export const VIDEO_RETENTION_DAYS = Number(process.env.VIDEO_RETENTION_DAYS || 2);

export function isWithinRetention(published, retentionDays = VIDEO_RETENTION_DAYS) {
  const publishedAt = new Date(published).getTime();
  if (Number.isNaN(publishedAt)) return false;
  return publishedAt >= Date.now() - retentionDays * 24 * 60 * 60 * 1000;
}

export const CHANNEL_IDS = [
  "UCI-7hequY2IuQjpuj6g9BlA",
  "UCbivggwUD5UjHhYmkha8DdQ",
  "UCUVJf9GvRRxUDauQi-qCcfQ",
];

// Fields staff may change with PUT /api/video/:id (the approve page sends the whole row back).
const EDITABLE_COLUMNS = ["titleEn", "titleTe", "title", "category", "URL", "thumbnail", "status"];

function decodeXml(text = "") {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractMatch(input, regex) {
  const match = input.match(regex);
  return match?.[1] ? decodeXml(match[1].trim()) : "";
}

export function extractVideoIdFromUrl(url = "") {
  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace("/", "").trim();
    }

    if (parsed.searchParams.get("v")) {
      return parsed.searchParams.get("v").trim();
    }

    const parts = parsed.pathname.split("/").filter(Boolean);
    const embedIndex = parts.indexOf("embed");
    if (embedIndex >= 0 && parts[embedIndex + 1]) {
      return parts[embedIndex + 1].trim();
    }

    return "";
  } catch {
    return "";
  }
}

export function parseYoutubeFeedXml(xml, channelId) {
  const entries = xml.match(/<entry[\s\S]*?<\/entry>/g) || [];

  return entries
    .map((entry) => {
      const videoId = extractMatch(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/i);
      const title = extractMatch(entry, /<title>([\s\S]*?)<\/title>/i);
      const published = extractMatch(entry, /<published>([^<]+)<\/published>/i);
      const link = extractMatch(entry, /<link[^>]*href="([^"]+)"/i);
      const thumbnail = extractMatch(entry, /<media:thumbnail[^>]*url="([^"]+)"/i);

      if (!videoId || !title || !published) return null;
      if (title.includes("Shorts") || title.includes("#")) return null;

      return {
        videoId,
        channelId,
        titleEn: title,
        titleTe: title,
        title,
        category: "YouTube",
        URL: link || `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        published,
        status: "Approved",
        source: "youtube_feed",
        createdAt: published,
      };
    })
    .filter(Boolean);
}

export async function fetchVideosFromChannel(channelId) {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const res = await fetch(feedUrl, { cache: "no-store", signal: AbortSignal.timeout(8000) });

  if (!res.ok) {
    throw new Error(`YouTube feed fetch failed for channel ${channelId} with ${res.status}`);
  }

  const xml = await res.text();
  return parseYoutubeFeedXml(xml, channelId);
}

// ---------------------------------------------------------------- reads

const VISIBLE_SQL = `status <> 'Unapproved' AND published >= now() - make_interval(days => $1)`;

const loadVideoList = () =>
  read(`SELECT * FROM videos WHERE ${VISIBLE_SQL} ORDER BY published DESC`, [VIDEO_RETENTION_DAYS]);

/** Videos for the public list (everything except Unapproved). `fresh` skips the cache. */
export async function getVideos({ fresh = false } = {}) {
  const rows = fresh
    ? toJson(await loadVideoList())
    : await cachedRead(loadVideoList, ["videos-list"], { tags: [TAGS.videos] });
  return (rows || []).filter((video) => isWithinRetention(video.published));
}

// Ids of every stored video (any status), so the sync can tell new feed entries
// apart without touching the database.
function getKnownVideoIds() {
  return cachedRead(
    async () => (await read(`SELECT "videoId" FROM videos`)).map((row) => row.videoId),
    ["videos-known-ids"],
    { tags: [TAGS.videos] }
  );
}

// ---------------------------------------------------------------- YouTube sync

const SYNC_INTERVAL_MS = 10 * 60 * 1000;
let lastSyncAt = 0;

/**
 * Pulls the channel feeds and inserts videos we do not have yet. Runs at most
 * once every 10 minutes per server instance unless forced. The feeds are free
 * to read; the database is written (and woken) only when there is a new video.
 * Never throws: a failed sync must not stop the video list from loading.
 */
export async function maybeSyncYoutube({ force = false } = {}) {
  const now = Date.now();
  if (!force && now - lastSyncAt < SYNC_INTERVAL_MS) return 0;
  // Claim the slot before awaiting so concurrent requests don't all sync at once.
  lastSyncAt = now;

  try {
    const results = await Promise.allSettled(CHANNEL_IDS.map(fetchVideosFromChannel));
    const fromFeeds = [];
    results.forEach((result, i) => {
      if (result.status === "fulfilled") fromFeeds.push(...result.value);
      else console.error("YouTube sync channel error:", CHANNEL_IDS[i], result.reason?.message);
    });

    const unique = new Map();
    for (const video of fromFeeds) {
      if (isWithinRetention(video.published) && !unique.has(video.videoId)) unique.set(video.videoId, video);
    }
    if (unique.size === 0) return 0;

    const known = new Set(await getKnownVideoIds());
    const fresh = [...unique.values()].filter((video) => !known.has(video.videoId));
    if (fresh.length === 0) return 0;

    // DO NOTHING keeps admin edits (status, titleTe, ...) on videos we already have.
    const inserted = await query(
      `INSERT INTO videos ("videoId", "channelId", "titleEn", "titleTe", title, category, "URL",
                           thumbnail, published, status, source, "createdAt")
       SELECT v."videoId", v."channelId", v."titleEn", v."titleTe", v.title, v.category, v."URL",
              v.thumbnail, v.published, v.status, v.source, v."createdAt"
       FROM jsonb_to_recordset($1::jsonb) AS v(
         "videoId" text, "channelId" text, "titleEn" text, "titleTe" text, title text, category text,
         "URL" text, thumbnail text, published timestamptz, status text, source text, "createdAt" timestamptz)
       ON CONFLICT ("videoId") DO NOTHING
       RETURNING "videoId"`,
      [JSON.stringify(fresh)]
    );
    if (inserted.length) invalidate(TAGS.videos);
    return inserted.length;
  } catch (error) {
    // Allow another attempt soon instead of waiting the full interval.
    lastSyncAt = now - SYNC_INTERVAL_MS + 60 * 1000;
    console.error("YouTube sync failed:", error?.message || error);
    return 0;
  }
}

// ---------------------------------------------------------------- writes

export async function saveVideoThumbnail(file) {
  if (!file || typeof file === "string") return file || "";
  return uploadFile(file, "video-thumbnails");
}

/** Adds (or replaces) a video added by staff; it starts as Pending. */
export async function upsertManualVideo(video) {
  const rows = await query(
    `INSERT INTO videos ("videoId", "titleEn", "titleTe", title, category, "URL", thumbnail, published, status, source)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now(), 'Pending', 'manual')
     ON CONFLICT ("videoId") DO UPDATE SET
       "titleEn" = EXCLUDED."titleEn", "titleTe" = EXCLUDED."titleTe", title = EXCLUDED.title,
       category = EXCLUDED.category, "URL" = EXCLUDED."URL", thumbnail = EXCLUDED.thumbnail,
       published = EXCLUDED.published, status = EXCLUDED.status, source = EXCLUDED.source
     RETURNING *`,
    [video.videoId, video.titleEn, video.titleTe, video.title, video.category, video.URL, video.thumbnail]
  );
  invalidate(TAGS.videos);
  return toJson(rows[0]);
}

export async function updateVideoById(videoId, payload) {
  const { clause, values } = buildSet(payload, EDITABLE_COLUMNS, 2);
  if (!clause) {
    const rows = await read(`SELECT * FROM videos WHERE "videoId" = $1`, [String(videoId)]);
    return toJson(rows[0] || null);
  }
  const rows = await query(`UPDATE videos SET ${clause} WHERE "videoId" = $1 RETURNING *`, [
    String(videoId),
    ...values,
  ]);
  invalidate(TAGS.videos);
  return toJson(rows[0] || null);
}

export async function deleteVideoById(videoId) {
  const rows = await query(`DELETE FROM videos WHERE "videoId" = $1 RETURNING thumbnail`, [String(videoId)]);
  if (rows.length) {
    invalidate(TAGS.videos);
    try {
      await deleteFilesByUrl(rows.map((row) => row.thumbnail)); // YouTube thumbnails are skipped
    } catch (error) {
      console.error("Failed to delete video thumbnail:", error?.message || error);
    }
  }
  return rows.length > 0;
}
