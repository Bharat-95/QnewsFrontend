import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { deleteVideoById, updateVideoById } from "@/lib/server/video";

export async function PUT(req, { params }) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const { videoId } = await params;
    const payload = await req.json().catch(() => ({}));

    const data = await updateVideoById(videoId, payload);
    if (!data) {
      return NextResponse.json({ success: false, message: "Video not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Error updating video");
  }
}

export async function DELETE(req, { params }) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const { videoId } = await params;
    await deleteVideoById(videoId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, "Error deleting video");
  }
}
