import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { getNewsById } from "@/lib/server/news";

export async function GET(_req, { params }) {
  try {
    const { newsId } = await params;
    const data = await getNewsById(newsId);
    if (!data) {
      return NextResponse.json({ message: "News not found" }, { status: 404 });
    }
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error, "Failed to fetch news");
  }
}
