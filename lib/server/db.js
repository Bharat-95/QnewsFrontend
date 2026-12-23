// Single entry point to the Postgres database (Neon in production).
//
// Production uses Neon's HTTP driver: every query is one HTTPS request, so there
// are no connections to pool or leak across serverless invocations, and a Neon
// compute that has scaled to zero wakes up automatically on the next query.
// A localhost DATABASE_URL uses the standard `pg` driver instead (local
// development and tests against a Docker / Homebrew Postgres).

let executorPromise = null;

function databaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing required env: DATABASE_URL");
  return url;
}

async function createExecutor() {
  const url = databaseUrl();
  const host = new URL(url).hostname;

  if (host === "localhost" || host === "127.0.0.1") {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: url, max: 5 });
    return async (text, params) => (await pool.query(text, params)).rows;
  }

  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  return (text, params) => sql.query(text, params);
}

function getExecutor() {
  if (!executorPromise) {
    executorPromise = createExecutor().catch((error) => {
      executorPromise = null;
      throw error;
    });
  }
  return executorPromise;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Errors worth retrying: the request never reached Postgres, or the compute was
// still waking up. SQL errors (constraint violations etc.) are never retried.
function isTransient(error) {
  if (error?.code && /^[0-9A-Z]{5}$/.test(error.code)) {
    // 57P01-57P03: server shutting down / cannot connect now; 08xxx: connection errors.
    return error.code.startsWith("08") || error.code.startsWith("57P");
  }
  return true;
}

export class DatabaseUnavailableError extends Error {
  constructor(cause) {
    super("The database is temporarily unavailable. Please try again.");
    this.status = 503;
    this.cause = cause;
  }
}

/**
 * Runs one parameterized statement and returns its rows.
 * Use $1, $2, ... placeholders; never interpolate values into `text`.
 * `retry: true` retries transient failures with backoff: only pass it for
 * statements that are safe to repeat (reads, or idempotent writes).
 */
export async function query(text, params = [], { retry = false } = {}) {
  const run = await getExecutor();
  const attempts = retry ? 3 : 1;
  let lastError;

  for (let i = 0; i < attempts; i += 1) {
    if (i > 0) await sleep(300 * 2 ** (i - 1) + Math.floor(Math.random() * 200));
    try {
      return await run(text, params);
    } catch (error) {
      lastError = error;
      if (!isTransient(error)) throw error;
    }
  }

  throw new DatabaseUnavailableError(lastError);
}

/** Shorthand for a read that may be retried. */
export function read(text, params = []) {
  return query(text, params, { retry: true });
}

/** Quotes a column name. Only call with names from a fixed allow-list. */
export function ident(name) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error(`Invalid column name: ${name}`);
  return `"${name}"`;
}

/**
 * Builds `"col1" = $n, "col2" = $n+1` from the allowed keys of `patch`.
 * Keys that are not in `allowed` are ignored, so a client can never write
 * columns it should not (likes, comments, createdAt, passwordHash, ...).
 */
export function buildSet(patch, allowed, startIndex = 1) {
  const columns = [];
  const values = [];
  for (const key of allowed) {
    if (patch?.[key] !== undefined) {
      values.push(patch[key]);
      columns.push(`${ident(key)} = $${startIndex + values.length - 1}`);
    }
  }
  return { clause: columns.join(", "), values };
}
