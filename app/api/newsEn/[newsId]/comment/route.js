import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { addComment, buildComment } from "@/lib/server/news";

export async function PUT(req, { params }) {
  try {
    const { newsId } = await params;
    const { userEmail, firstName, lastName, comment } = await req.json().catch(() => ({}));

    if (!userEmail || !String(comment || "").trim()) {
      return NextResponse.json({ message: "userEmail and comment are required" }, { status: 400 });
    }

    const newComment = buildComment({ userEmail, firstName, lastName, comment: String(comment).trim() });
    const data = await addComment(newsId, newComment);
    if (!data) return NextResponse.json({ message: "News not found" }, { status: 404 });

    return NextResponse.json({ success: true, data, comment: newComment });
  } catch (error) {
    return errorResponse(error, "Comment failed");
  }
}
