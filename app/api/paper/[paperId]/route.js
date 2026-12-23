import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { getPaperById } from "@/lib/server/paper";

export async function GET(_req, { params }) {
  try {
    const { paperId } = await params;
    const data = await getPaperById(paperId);
    if (!data) {
      return NextResponse.json({ success: false, message: "Paper not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Failed to fetch paper");
  }
}
