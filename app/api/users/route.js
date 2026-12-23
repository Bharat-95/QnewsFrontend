import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { NO_STORE_HEADERS } from "@/lib/server/cache";
import { listUsers } from "@/lib/server/users";

export async function GET(req) {
  try {
    await requireAuth(req, { roles: ROLES.ADMIN });
    const users = await listUsers();
    return NextResponse.json({ data: users }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Failed to fetch users");
  }
}
