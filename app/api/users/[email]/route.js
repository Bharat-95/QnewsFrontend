import { NextResponse } from "next/server";
import { ROLES, errorResponse, isAdmin, requireAuth } from "@/lib/server/auth";
import { VALID_ROLES, deleteUserByEmail, findUserByEmail, normalizeEmail, updateUserByEmail } from "@/lib/server/users";

// Fields a signed-in user may change on their own profile.
const SELF_EDITABLE = ["firstName", "lastName", "phoneNumber"];
// Extra fields only admins may change.
const ADMIN_EDITABLE = [...SELF_EDITABLE, "role", "status"];

export async function PUT(req, { params }) {
  try {
    const session = await requireAuth(req);
    const { email } = await params;
    const targetEmail = normalizeEmail(decodeURIComponent(email));
    const isSelf = session.email === targetEmail;
    const admin = isAdmin(session);

    if (!isSelf && !admin) {
      return NextResponse.json({ success: false, message: "You can only edit your own account." }, { status: 403 });
    }

    const target = await findUserByEmail(targetEmail);
    if (!target) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const patch = await req.json().catch(() => ({}));
    // Nobody changes their own role or status.
    const allowed = admin && !isSelf ? ADMIN_EDITABLE : SELF_EDITABLE;

    if (allowed.includes("role") && patch.role !== undefined && !VALID_ROLES.has(patch.role)) {
      return NextResponse.json({ success: false, message: "Invalid role" }, { status: 400 });
    }

    // Only a SuperAdmin may grant SuperAdmin or modify an existing SuperAdmin.
    const touchesSuperAdmin = target.role === "SuperAdmin" || (allowed.includes("role") && patch.role === "SuperAdmin");
    if (touchesSuperAdmin && !isSelf && !ROLES.SUPERADMIN.includes(session.role)) {
      return NextResponse.json({ success: false, message: "Only a SuperAdmin can do this." }, { status: 403 });
    }

    const updated = await updateUserByEmail(targetEmail, patch, allowed);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return errorResponse(error, "Failed to update user");
  }
}

export async function DELETE(req, { params }) {
  try {
    const session = await requireAuth(req);
    const { email } = await params;
    const targetEmail = normalizeEmail(decodeURIComponent(email));
    const isSelf = session.email === targetEmail;

    if (!isSelf && !isAdmin(session)) {
      return NextResponse.json({ success: false, message: "You can only delete your own account." }, { status: 403 });
    }

    const user = await findUserByEmail(targetEmail);
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    if (!isSelf && user.role === "SuperAdmin" && !ROLES.SUPERADMIN.includes(session.role)) {
      return NextResponse.json({ success: false, message: "Only a SuperAdmin can do this." }, { status: 403 });
    }

    await deleteUserByEmail(targetEmail);
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, "Failed to delete user");
  }
}
