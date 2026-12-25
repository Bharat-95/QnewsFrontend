import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { NO_STORE_HEADERS } from "@/lib/server/cache";
import { createStaff, listStaff } from "@/lib/server/staff";

// Staff (reporter) profiles. Anyone who adds news can list them (?active=1 for
// the add-news picker); only admins can change them.
export async function GET(req) {
  try {
    await requireAuth(req, { roles: ROLES.STAFF });
    const activeOnly = new URL(req.url).searchParams.get("active") === "1";
    const data = await listStaff({ activeOnly });
    return NextResponse.json({ data }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Failed to fetch staff");
  }
}

export async function POST(req) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const body = await req.json().catch(() => ({}));
    const data = await createStaff(body);
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Failed to add staff");
  }
}
