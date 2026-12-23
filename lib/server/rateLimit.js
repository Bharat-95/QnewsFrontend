import { query } from "./db";

// Fixed-window rate limiting stored in Postgres (one atomic upsert per check),
// so limits hold across all server instances without an extra service.
// Supabase Auth did this for us before; our own sign-in must do it too.

export const LIMITS = {
  signinEmail: { max: 10, windowSeconds: 15 * 60 },
  signinIp: { max: 50, windowSeconds: 15 * 60 },
  signupIp: { max: 10, windowSeconds: 60 * 60 },
  refreshIp: { max: 120, windowSeconds: 15 * 60 },
};

export class RateLimitError extends Error {
  constructor(retryAfterSeconds) {
    super("Too many attempts. Please try again later.");
    this.status = 429;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** Counts one attempt for `key`; throws RateLimitError once the limit is passed. */
export async function hitRateLimit(key, { max, windowSeconds }) {
  const rows = await query(
    `INSERT INTO auth_rate_limits AS r (key, count, window_start)
     VALUES ($1, 1, now())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN r.window_start < now() - make_interval(secs => $2) THEN 1 ELSE r.count + 1 END,
       window_start = CASE WHEN r.window_start < now() - make_interval(secs => $2) THEN now() ELSE r.window_start END
     RETURNING count,
       GREATEST(1, CEIL(EXTRACT(EPOCH FROM (window_start + make_interval(secs => $2) - now()))))::int AS retry_after`,
    [key, windowSeconds]
  );
  const { count, retry_after: retryAfter } = rows[0];
  if (count > max) throw new RateLimitError(retryAfter);
}

/** Clears a key, e.g. the per-email sign-in counter after a successful sign-in. */
export async function resetRateLimit(key) {
  await query("DELETE FROM auth_rate_limits WHERE key = $1", [key]);
}

export function clientIp(req) {
  const forwarded = req.headers.get("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0] : req.headers.get("x-real-ip") || "unknown").trim();
}
