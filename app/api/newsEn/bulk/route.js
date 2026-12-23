import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { deleteNewsByIds } from "@/lib/server/news";

export async function DELETE(req) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const { ids } = await req.json().catch(() => ({}));

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ message: "ids is required" }, { status: 400 });
    }

    await deleteNewsByIds(ids);
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, "Bulk delete failed");
  }
}
