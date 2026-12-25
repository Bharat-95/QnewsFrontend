import { NextResponse, after } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { PUBLIC_CACHE_HEADERS } from "@/lib/server/cache";
import { deleteNewsByIds, getNewsById, updateNewsById } from "@/lib/server/news";
import { notifyNewsApproved } from "@/lib/server/notifications";

export async function GET(_req, { params }) {
  try {
    const { newsId } = await params;
    const data = await getNewsById(newsId);
    if (!data) {
      return NextResponse.json({ message: "News not found" }, { status: 404 });
    }
    return NextResponse.json({ data }, { headers: PUBLIC_CACHE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Failed to fetch news");
  }
}

export async function PUT(req, { params }) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const { newsId } = await params;
    const payload = await req.json().catch(() => ({}));

    const data = await updateNewsById(newsId, payload);
    if (!data) {
      return NextResponse.json({ success: false, message: "News not found" }, { status: 404 });
    }
    // Announce newly approved news to app users, after the response is sent.
    if (data.status === "Approved") {
      after(() => notifyNewsApproved(newsId));
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Failed to update news");
  }
}

export async function DELETE(req, { params }) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const { newsId } = await params;

    const deleted = await deleteNewsByIds([newsId]);
    if (!deleted) {
      return NextResponse.json({ success: false, message: "News not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, "Failed to delete news");
  }
}
