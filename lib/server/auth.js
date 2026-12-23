import { NextResponse } from "next/server";
import { verifyAccessToken } from "./tokens";
import { findUserById } from "./users";

export const ROLES = {
  STAFF: ["Employee", "Admin", "SuperAdmin"],
  ADMIN: ["Admin", "SuperAdmin"],
  SUPERADMIN: ["SuperAdmin"],
};

export class AuthError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function bearerToken(req) {
  const header = req.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

// Verifies the access token and loads the user's current profile. The profile
// is read from the database on every call (not trusted from the token), so a
// block or a role change takes effect immediately. Returns null when there is
// no valid session.
export async function getSession(req) {
  const token = bearerToken(req);
  if (!token) return null;

  const userId = await verifyAccessToken(token);
  if (!userId) return null;

  const profile = await findUserById(userId);
  if (!profile) return null;

  return { profile, email: profile.qnews, role: profile.role };
}

// Throws AuthError (401/403) unless the caller is signed in, not blocked,
// and (when roles are given) has one of the allowed roles.
export async function requireAuth(req, { roles } = {}) {
  const session = await getSession(req);
  if (!session) throw new AuthError("Please log in again.", 401);
  if (session.profile.status === "Blocked") throw new AuthError("User is blocked", 403);
  if (roles && !roles.includes(session.role)) {
    throw new AuthError("You do not have permission to do this.", 403);
  }
  return session;
}

export function isAdmin(session) {
  return !!session && ROLES.ADMIN.includes(session.role);
}

export function authErrorResponse(error) {
  if (error instanceof AuthError) {
    return NextResponse.json({ success: false, message: error.message }, { status: error.status });
  }
  return null;
}

/**
 * Standard error response for route handlers: auth errors keep their status,
 * known errors (validation, rate limit, database unavailable) use theirs, and
 * anything else becomes a 500 without leaking internals.
 */
export function errorResponse(error, fallbackMessage, extra = {}) {
  const authRes = authErrorResponse(error);
  if (authRes) return authRes;

  const status = Number.isInteger(error?.status) ? error.status : 500;
  if (status >= 500) console.error(fallbackMessage, error);
  const headers = error?.retryAfterSeconds ? { "Retry-After": String(error.retryAfterSeconds) } : undefined;
  const message = status >= 500 && status !== 503 ? fallbackMessage : error?.message || fallbackMessage;
  return NextResponse.json({ success: false, message, ...extra }, { status, headers });
}
