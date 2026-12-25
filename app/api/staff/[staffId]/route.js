import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { deleteStaff, updateStaff } from "@/lib/server/staff";

export async function PUT(req, { params }) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const { staffId } = await params;
    const body = await req.json().catch(() => ({}));
    const data = await updateStaff(staffId, body);
    if (!data) return NextResponse.json({ success: false, message: "Staff not found" }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return errorResponse(error, "Failed to update staff");
  }
}

// Articles they reported keep their byline (it is copied onto each article).
export async function DELETE(req, { params }) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const { staffId } = await params;
    const deleted = await deleteStaff(staffId);
    if (!deleted) return NextResponse.json({ success: false, message: "Staff not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, "Failed to delete staff");
  }
}
