// Applies the SQL files in db/migrations, in name order, exactly once each.
// Applied files are recorded in the schema_migrations table, and each file runs
// in its own transaction, so a failed migration leaves the database unchanged.
//
// Usage:  npm run db:migrate          (reads DATABASE_URL from .env.local or .env)

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

async function loadEnvFile(name) {
  try {
    const text = await readFile(path.join(root, name), "utf8");
    for (const line of text.split("\n")) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (match && process.env[match[1]] === undefined) {
        process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
      }
    }
  } catch {
    // File is optional.
  }
}

async function connect(url) {
  const host = new URL(url).hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    const { default: pg } = await import("pg");
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    return { query: (text, params) => client.query(text, params), end: () => client.end() };
  }
  // A WebSocket client (not the one-shot HTTP driver) so a whole file runs in one transaction.
  const { Client } = await import("@neondatabase/serverless");
  const client = new Client({ connectionString: url });
  await client.connect();
  return { query: (text, params) => client.query(text, params), end: () => client.end() };
}

await loadEnvFile(".env.local");
await loadEnvFile(".env");

// Migrations use the direct (unpooled) connection when available.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const db = await connect(url);
try {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);

  const { rows } = await db.query("SELECT name FROM schema_migrations");
  const applied = new Set(rows.map((row) => row.name));
  const dir = path.join(root, "db", "migrations");
  const files = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();

  let count = 0;
  for (const name of files) {
    if (applied.has(name)) continue;
    const sql = await readFile(path.join(dir, name), "utf8");
    process.stdout.write(`Applying ${name} ... `);
    try {
      await db.query("BEGIN");
      await db.query(sql);
      await db.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
      await db.query("COMMIT");
      count += 1;
      console.log("done");
    } catch (error) {
      await db.query("ROLLBACK").catch(() => {});
      console.log("failed");
      throw error;
    }
  }

  console.log(count ? `Applied ${count} migration(s).` : "Database is up to date.");
} finally {
  await db.end();
}
