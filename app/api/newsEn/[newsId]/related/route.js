import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { PUBLIC_CACHE_HEADERS } from "@/lib/server/cache";
import { getRelatedNews } from "@/lib/server/news";

export async function GET(_req, { params }) {
  try {
    const { newsId } = await params;
    const data = await getRelatedNews(newsId);
    return NextResponse.json({ data }, { headers: PUBLIC_CACHE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Failed to fetch related news");
  }
}
