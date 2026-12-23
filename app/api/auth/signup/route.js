import { NextResponse } from "next/server";
import { ROLES, errorResponse, getSession } from "@/lib/server/auth";
import { NO_STORE_HEADERS } from "@/lib/server/cache";
import { hashPassword, validatePassword } from "@/lib/server/passwords";
import { LIMITS, clientIp, hitRateLimit } from "@/lib/server/rateLimit";
import { createSession } from "@/lib/server/tokens";
import { VALID_ROLES, createUser, normalizeEmail, sessionUser } from "@/lib/server/users";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = normalizeEmail(body.email);
    const { password, firstName = "", lastName = "", phoneNumber = "", role = "User" } = body;

    // Public sign-ups are always "User". A higher role is only honoured when a
    // signed-in Admin/SuperAdmin creates the account (register-users page), and
    // only a SuperAdmin can create another SuperAdmin.
    let normalizedRole = "User";
    if (role !== "User" && VALID_ROLES.has(role)) {
      const caller = await getSession(req);
      const callerIsAdmin = caller && caller.profile.status !== "Blocked" && ROLES.ADMIN.includes(caller.role);
      if (!callerIsAdmin) {
        return NextResponse.json({ message: "Only an admin can create staff accounts." }, { status: 403 });
      }
      if (role === "SuperAdmin" && caller.role !== "SuperAdmin") {
        return NextResponse.json({ message: "Only a SuperAdmin can create a SuperAdmin." }, { status: 403 });
      }
      normalizedRole = role;
    }

    if (!email || !password) {
      return NextResponse.json({ message: "Email and password are required" }, { status: 400 });
    }
    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ message: "Please enter a valid email address" }, { status: 400 });
    }
    const passwordProblem = validatePassword(password);
    if (passwordProblem) {
      return NextResponse.json({ message: passwordProblem }, { status: 400 });
    }

    // Admins creating staff accounts are not limited.
    if (normalizedRole === "User") {
      await hitRateLimit(`signup-ip:${clientIp(req)}`, LIMITS.signupIp);
    }

    const user = await createUser({
      email,
      passwordHash: await hashPassword(password),
      firstName,
      lastName,
      phoneNumber,
      role: normalizedRole,
    });

    const { token, refreshToken } = await createSession(user);

    return NextResponse.json({ token, refreshToken, user: sessionUser(user) }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Signup failed");
  }
}
