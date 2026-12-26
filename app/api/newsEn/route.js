import { NextResponse, after } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { NO_STORE_HEADERS, PUBLIC_CACHE_HEADERS } from "@/lib/server/cache";
import { createNews, getAllNews, getNewsList, saveNewsImage } from "@/lib/server/news";
import { notifyNewsApproved } from "@/lib/server/notifications";
import { runCleanupIfDue } from "@/lib/server/retention";
import { getStaffById, reporterSnapshot } from "@/lib/server/staff";

const LIST_PARAMS = ["category", "status", "sort", "limit"];

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    after(runCleanupIfDue);

    // List mode: filtered, limited, card columns only. Used by the public pages.
    if (LIST_PARAMS.some((key) => searchParams.has(key))) {
      const data = await getNewsList({
        category: searchParams.get("category") || undefined,
        status: searchParams.get("status") || undefined,
        sort: searchParams.get("sort") || undefined,
        limit: searchParams.get("limit") || undefined,
      });
      return NextResponse.json({ data }, { headers: PUBLIC_CACHE_HEADERS });
    }

    // No params: full rows. The installed mobile app calls this on every
    // category/trending screen, so it is cached. Admin pages pass ?fresh=1 to
    // bypass both caches and always see the latest rows.
    const fresh = searchParams.get("fresh") === "1";
    const data = await getAllNews({ fresh });
    return NextResponse.json({ data }, { headers: fresh ? NO_STORE_HEADERS : PUBLIC_CACHE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Failed to fetch news");
  }
}

export async function POST(req) {
  try {
    await requireAuth(req, { roles: ROLES.STAFF });
    const formData = await req.formData();
    const field = (name) => formData.get(name)?.toString() || "";
    const fields = {
      headlineEn: field("headlineEn"),
      headlineTe: field("headlineTe"),
      newsEn: field("newsEn"),
      newsTe: field("newsTe"),
      category: field("category"),
      employeeId: field("employeeId"),
    };
    const imageInput = formData.get("image");

    // The add-news page sends the chosen reporter; their name also goes into
    // employeeId, which older app versions show as the byline.
    const staffId = field("staffId");
    if (staffId) {
      const staff = await getStaffById(staffId);
      if (!staff || !staff.active) {
        return NextResponse.json({ message: "Selected staff member was not found" }, { status: 400 });
      }
      fields.employeeId = staff.nameEn;
      fields.staffId = staff.staffId;
      fields.reporter = reporterSnapshot(staff);
    }

    const required = ["headlineEn", "headlineTe", "newsEn", "newsTe", "category", "employeeId"];
    if (required.some((name) => !fields[name])) {
      return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
    }

    // The add-news page uploads the image to R2 first and sends its URL; a
    // file sent in the form is uploaded here instead.
    fields.image =
      typeof imageInput === "string"
        ? imageInput
        : imageInput && typeof imageInput === "object"
          ? await saveNewsImage(imageInput)
          : "";

    const data = await createNews(fields);
    // Stories are approved on creation, so announce them to app users now
    // (once per story; after the response is sent, so a slow push never delays it).
    if (data?.newsId && data.status === "Approved") {
      after(() => notifyNewsApproved(data.newsId));
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Failed to add news");
  }
}
