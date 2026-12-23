import { NextResponse, after } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { NO_STORE_HEADERS, PUBLIC_CACHE_HEADERS } from "@/lib/server/cache";
import { runCleanupIfDue } from "@/lib/server/retention";
import {
  extractVideoIdFromUrl,
  getVideos,
  maybeSyncYoutube,
  saveVideoThumbnail,
  upsertManualVideo,
} from "@/lib/server/video";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const forceSync = searchParams.get("sync") === "1";
    const fresh = forceSync || searchParams.get("fresh") === "1";

    // At most every 10 minutes, new uploads on the YouTube channels are added
    // before the list is read, exactly as before. A failed sync never blocks the list.
    await maybeSyncYoutube({ force: forceSync });
    after(runCleanupIfDue);

    const data = await getVideos({ fresh });
    return NextResponse.json(
      { success: true, message: "Videos fetched successfully", data },
      { headers: fresh ? NO_STORE_HEADERS : PUBLIC_CACHE_HEADERS }
    );
  } catch (error) {
    return errorResponse(error, "Error fetching videos");
  }
}

export async function POST(req) {
  try {
    await requireAuth(req, { roles: ROLES.STAFF });
    const formData = await req.formData();
    const titleEn = (formData.get("titleEn") || "").toString().trim();
    const titleTe = (formData.get("titleTe") || "").toString().trim();
    const category = (formData.get("category") || "").toString().trim();
    const URL = (formData.get("URL") || "").toString().trim();
    const thumbnailInput = formData.get("thumbnail");

    if (!titleEn || !titleTe || !URL) {
      return NextResponse.json({ success: false, message: "titleEn, titleTe, URL are required" }, { status: 400 });
    }

    const videoId = extractVideoIdFromUrl(URL);
    if (!videoId) {
      return NextResponse.json({ success: false, message: "Invalid YouTube URL" }, { status: 400 });
    }

    const thumbnail = await saveVideoThumbnail(thumbnailInput);
    const data = await upsertManualVideo({
      videoId,
      titleEn,
      titleTe,
      title: titleEn,
      category: category || "Recorded",
      URL,
      thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Error adding video");
  }
}
