import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { addReply, buildReply } from "@/lib/server/news";

export async function PUT(req, { params }) {
  try {
    const { newsId } = await params;
    const { commentId, userEmail, firstName, lastName, reply } = await req.json().catch(() => ({}));

    if (!commentId || !userEmail || !String(reply || "").trim()) {
      return NextResponse.json({ message: "commentId, userEmail and reply are required" }, { status: 400 });
    }

    const newReply = buildReply({ userEmail, firstName, lastName, reply: String(reply).trim() });
    const data = await addReply(newsId, commentId, newReply);
    if (!data) return NextResponse.json({ message: "News not found" }, { status: 404 });

    return NextResponse.json({ success: true, reply: newReply });
  } catch (error) {
    return errorResponse(error, "Reply failed");
  }
}
