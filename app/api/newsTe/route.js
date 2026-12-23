import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { getAllNews } from "@/lib/server/news";

export async function GET() {
  try {
    return NextResponse.json({ data: await getAllNews() });
  } catch (error) {
    return errorResponse(error, "Failed to fetch news");
  }
}
