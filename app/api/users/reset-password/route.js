import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/auth";
import { hashPassword, validatePassword } from "@/lib/server/passwords";
import { MAX_ATTEMPTS, codesMatch, deleteCode, getCodeRow, recordFailedAttempt } from "@/lib/server/resetCodes";
import { revokeAllRefreshTokens } from "@/lib/server/tokens";
import { findUserByEmail, normalizeEmail, setPassword } from "@/lib/server/users";

// Resets a password only with a valid, unexpired code that the server emailed
// (see /api/users/reset-password/request). The code is never sent to the browser.
export async function POST(req) {
  try {
    const { email, code, newPassword } = await req.json().catch(() => ({}));
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !code || !newPassword) {
      return NextResponse.json(
        { success: false, message: "Email, code and new password are required" },
        { status: 400 }
      );
    }
    const passwordProblem = validatePassword(newPassword);
    if (passwordProblem) {
      return NextResponse.json({ success: false, message: passwordProblem }, { status: 400 });
    }

    const row = await getCodeRow(normalizedEmail);
    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { success: false, message: "This code has expired. Please request a new one." },
        { status: 400 }
      );
    }
    if (row.attempts >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { success: false, message: "Too many wrong attempts. Please request a new code." },
        { status: 429 }
      );
    }
    if (!codesMatch(normalizedEmail, code, row.code_hash)) {
      await recordFailedAttempt(normalizedEmail);
      return NextResponse.json({ success: false, message: "Invalid code." }, { status: 400 });
    }

    const user = await findUserByEmail(normalizedEmail);
    if (!user) {
      await deleteCode(normalizedEmail);
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    await setPassword(user.id, await hashPassword(newPassword));
    // Sign out every device that used the old password.
    await revokeAllRefreshTokens(user.id);
    await deleteCode(normalizedEmail);

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error, "Failed to reset password");
  }
}
