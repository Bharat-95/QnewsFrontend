import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { NO_STORE_HEADERS } from "@/lib/server/cache";
import { burnPasswordCheck, verifyPassword } from "@/lib/server/passwords";
import { LIMITS, clientIp, hitRateLimit, resetRateLimit } from "@/lib/server/rateLimit";
import { createSession } from "@/lib/server/tokens";
import { findUserForSignIn, normalizeEmail, sessionUser } from "@/lib/server/users";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = normalizeEmail(body.email);
    const { password } = body;

    if (!email || !password) {
      return NextResponse.json({ message: "Email and password are required" }, { status: 400 });
    }

    await hitRateLimit(`signin-ip:${clientIp(req)}`, LIMITS.signinIp);
    await hitRateLimit(`signin:${email}`, LIMITS.signinEmail);

    const user = await findUserForSignIn(email);
    let valid = false;
    if (user) valid = await verifyPassword(password, user.passwordHash);
    else await burnPasswordCheck(password);

    // One message for unknown email and wrong password, so accounts can't be probed.
    if (!valid) {
      return NextResponse.json({ message: "Invalid login credentials" }, { status: 400 });
    }

    if (user.status === "Blocked") {
      return NextResponse.json({ message: "User is blocked" }, { status: 403 });
    }

    await resetRateLimit(`signin:${email}`);
    const { token, refreshToken } = await createSession(user);

    return NextResponse.json({ token, refreshToken, user: sessionUser(user) }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Signin failed");
  }
}
