import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { NO_STORE_HEADERS } from "@/lib/server/cache";
import { LIMITS, clientIp, hitRateLimit } from "@/lib/server/rateLimit";
import { consumeRefreshToken, createSession } from "@/lib/server/tokens";
import { findUserById } from "@/lib/server/users";

const EXPIRED = { message: "Session expired. Please log in again." };

// Exchanges a refresh token for a new access + refresh token pair, so users are
// not logged out every hour when their access token expires. The old refresh
// token stops working (rotation).
export async function POST(req) {
  try {
    const { refreshToken } = await req.json().catch(() => ({}));
    if (!refreshToken) {
      return NextResponse.json({ message: "refreshToken is required" }, { status: 400 });
    }

    await hitRateLimit(`refresh-ip:${clientIp(req)}`, LIMITS.refreshIp);

    const userId = await consumeRefreshToken(refreshToken);
    const user = userId ? await findUserById(userId) : null;
    if (!user) return NextResponse.json(EXPIRED, { status: 401 });
    if (user.status === "Blocked") {
      return NextResponse.json({ message: "User is blocked" }, { status: 403 });
    }

    const session = await createSession(user);
    return NextResponse.json(session, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Could not refresh the session");
  }
}
