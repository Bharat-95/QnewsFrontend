import { query } from "./db";

// Push notifications through OneSignal, the service the QNews mobile app
// registers with. Nothing is sent unless ONESIGNAL_API_KEY is set.
const ONESIGNAL_URL = "https://api.onesignal.com/notifications";
const APP_ID = process.env.ONESIGNAL_APP_ID || "dc0dc5b0-259d-4e15-a368-cabe512df1b8";
const ANDROID_CHANNEL_ID =
  process.env.ONESIGNAL_ANDROID_CHANNEL_ID || "1b44f8cc-89b4-4006-bc9b-56d12ef6dd5e";

function authHeader(key) {
  // New OneSignal keys ("os_v2_...") use "Key"; older REST API keys use "Basic".
  return key.startsWith("os_v2_") ? `Key ${key}` : `Basic ${key}`;
}

// Who receives it. ONESIGNAL_TEST_SUBSCRIPTION_IDS (comma-separated) sends only
// to those devices, for testing; otherwise the ONESIGNAL_SEGMENT segment.
function audience() {
  const testIds = (process.env.ONESIGNAL_TEST_SUBSCRIPTION_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (testIds.length) return { include_subscription_ids: testIds };
  return { included_segments: [process.env.ONESIGNAL_SEGMENT || "Total Subscriptions"] };
}

function shorten(text, max = 90) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export function buildNewsNotification(news) {
  const headline = news.headlineTe || news.headlineEn || "";
  const payload = {
    app_id: APP_ID,
    ...audience(),
    // One send per article, even if the request is retried.
    idempotency_key: news.newsId,
    headings: { en: "Latest News", te: "తాజా వార్తలు" },
    contents: { en: shorten(news.headlineEn || headline), te: shorten(headline) },
    data: { newsId: news.newsId, headlineTe: news.headlineTe, image: news.image },
    web_url: `https://www.qnews.in/news/${news.newsId}`,
    android_channel_id: ANDROID_CHANNEL_ID,
    buttons: [{ id: "view", text: "Read More" }],
  };
  if (news.image) {
    payload.big_picture = news.image;
    payload.ios_attachments = { id1: news.image };
  }
  return payload;
}

// Sends the notification for an approved article, once. Never throws: a
// failed push must not fail the approval.
export async function notifyNewsApproved(newsId) {
  const key = process.env.ONESIGNAL_API_KEY;
  if (!key) return { sent: false, reason: "ONESIGNAL_API_KEY not set" };

  let news;
  try {
    // Claim the article first so two approvals at once can't both send.
    const rows = await query(
      `UPDATE news SET "notifiedAt" = now()
        WHERE "newsId" = $1 AND status = 'Approved' AND "notifiedAt" IS NULL
        RETURNING "newsId", "headlineEn", "headlineTe", image`,
      [newsId]
    );
    news = rows[0];
    if (!news) return { sent: false, reason: "not approved or already notified" };

    const res = await fetch(ONESIGNAL_URL, {
      method: "POST",
      headers: { Authorization: authHeader(key), "Content-Type": "application/json" },
      body: JSON.stringify(buildNewsNotification(news)),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.errors) {
      throw new Error(`OneSignal ${res.status}: ${JSON.stringify(body.errors || body).slice(0, 300)}`);
    }
    return { sent: true, id: body.id, recipients: body.recipients };
  } catch (error) {
    console.error("News notification failed", newsId, error.message);
    // Release the claim so a later approval can try again.
    if (news) {
      await query(`UPDATE news SET "notifiedAt" = NULL WHERE "newsId" = $1`, [newsId]).catch(() => {});
    }
    return { sent: false, reason: error.message };
  }
}
