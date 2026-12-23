import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { PUBLIC_CACHE_HEADERS } from "@/lib/server/cache";
import { createPaper, getPapers, savePaperFile, savePaperThumbnail } from "@/lib/server/paper";

export async function GET() {
  try {
    const data = await getPapers();
    return NextResponse.json({ success: true, data }, { headers: PUBLIC_CACHE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Failed to fetch papers");
  }
}

export async function POST(req) {
  try {
    await requireAuth(req, { roles: ROLES.STAFF });
    const formData = await req.formData();
    const file = formData.get("file");
    const thumbnail = formData.get("thumbnail");
    const fileUrlInput = formData.get("fileUrl")?.toString() || "";
    const thumbnailUrlInput = formData.get("thumbnailUrl")?.toString() || "";
    const date = (formData.get("date") || "").toString().trim();
    const month = (formData.get("month") || "").toString().trim();
    const year = (formData.get("year") || "").toString().trim();

    if ((!file && !fileUrlInput) || (!thumbnail && !thumbnailUrlInput) || !date || !month || !year) {
      return NextResponse.json(
        { success: false, message: "file/fileUrl, thumbnail/thumbnailUrl, date, month, year are required" },
        { status: 400 }
      );
    }

    const published = new Date(Number(year), Number(month) - 1, Number(date));
    if (Number.isNaN(published.getTime())) {
      return NextResponse.json({ success: false, message: "Invalid date" }, { status: 400 });
    }

    const data = await createPaper({
      date,
      month,
      year,
      fileUrl: fileUrlInput || (await savePaperFile(file)),
      thumbnailUrl: thumbnailUrlInput || (await savePaperThumbnail(thumbnail)),
      publishedAt: published.toISOString(),
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Failed to upload paper");
  }
}
