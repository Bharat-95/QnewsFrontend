import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { query } from "./db";

// Session tokens, same shape the website and the mobile app already handle:
// - access token: a signed JWT (HS256) valid for 1 hour, sent as "Bearer <token>".
// - refresh token: a random opaque string valid for 30 days, exchanged at
//   /api/auth/refresh for a new pair. Each refresh token works once (rotation);
//   only its SHA-256 hash is stored.

const ACCESS_TOKEN_SECONDS = 60 * 60;
const REFRESH_TOKEN_DAYS = 30;
const ISSUER = "qgroupmedia";
const AUDIENCE = "qnews-api";

let secretKey = null;
function jwtSecret() {
  if (!secretKey) {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error("JWT_SECRET must be set to a random string of at least 32 characters");
    }
    secretKey = new TextEncoder().encode(secret);
  }
  return secretKey;
}

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

export async function signAccessToken(user) {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_SECONDS}s`)
    .sign(jwtSecret());
}

/** Returns the user id from a valid access token, or null. */
export async function verifyAccessToken(token) {
  try {
    const { payload } = await jwtVerify(token, jwtSecret(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function issueRefreshToken(userId) {
  const token = randomBytes(32).toString("base64url");
  await query(
    `INSERT INTO refresh_tokens (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), userId, REFRESH_TOKEN_DAYS]
  );
  return token;
}

/** Issues a new access + refresh token pair for the user. */
export async function createSession(user) {
  const [token, refreshToken] = await Promise.all([signAccessToken(user), issueRefreshToken(user.id)]);
  return { token, refreshToken };
}

/**
 * Consumes a refresh token (it cannot be used again) and returns the user id
 * it belonged to, or null if it is unknown or expired.
 */
export async function consumeRefreshToken(token) {
  if (typeof token !== "string" || !token) return null;
  const rows = await query(
    `DELETE FROM refresh_tokens WHERE token_hash = $1 RETURNING user_id, expires_at > now() AS valid`,
    [sha256(token)]
  );
  return rows[0]?.valid ? rows[0].user_id : null;
}

/** Signs the user out everywhere (after a password reset). */
export async function revokeAllRefreshTokens(userId) {
  await query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
}
