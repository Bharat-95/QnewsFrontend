import { NextResponse, after } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { PUBLIC_CACHE_HEADERS } from "@/lib/server/cache";
import { getNewsList } from "@/lib/server/news";
import { runCleanupIfDue } from "@/lib/server/retention";

export async function GET() {
  try {
    after(runCleanupIfDue);
    const data = await getNewsList({ limit: 50 });
    return NextResponse.json({ data }, { headers: PUBLIC_CACHE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Failed to fetch latest news");
  }
}
