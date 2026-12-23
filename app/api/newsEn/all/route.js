import { errorResponse } from "@/lib/server/auth";
import { NextResponse } from "next/server";
import { getAllNews } from "@/lib/server/news";

// Returns a bare array (not { data }), as it always has.
export async function GET() {
  try {
    return NextResponse.json(await getAllNews());
  } catch (error) {
    return errorResponse(error, "Failed to fetch all news");
  }
}
