import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { unlikeNews } from "@/lib/server/news";

export async function PUT(req, { params }) {
  try {
    const { newsId } = await params;
    const { userEmail } = await req.json().catch(() => ({}));

    if (!userEmail) {
      return NextResponse.json({ message: "userEmail is required" }, { status: 400 });
    }

    const data = await unlikeNews(newsId, String(userEmail));
    if (!data) {
      return NextResponse.json({ message: "News not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Unlike failed");
  }
}
