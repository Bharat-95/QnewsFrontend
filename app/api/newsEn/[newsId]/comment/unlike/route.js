import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { unlikeComment } from "@/lib/server/news";

export async function PUT(req, { params }) {
  try {
    const { newsId } = await params;
    const { commentId, userEmail } = await req.json().catch(() => ({}));

    if (!commentId || !userEmail) {
      return NextResponse.json({ message: "commentId and userEmail are required" }, { status: 400 });
    }

    const data = await unlikeComment(newsId, commentId, String(userEmail));
    if (!data) return NextResponse.json({ message: "News not found" }, { status: 404 });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Comment unlike failed");
  }
}
