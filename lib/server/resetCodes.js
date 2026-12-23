import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { query, read } from "./db";

export const CODE_TTL_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 60;

function secret() {
  const value = process.env.PASSWORD_RESET_SECRET || process.env.JWT_SECRET;
  if (!value) throw new Error("Missing PASSWORD_RESET_SECRET / JWT_SECRET");
  return value;
}

export function hashCode(email, code) {
  return createHmac("sha256", secret()).update(`${email}:${code}`).digest("hex");
}

export function codesMatch(email, code, storedHash) {
  const a = Buffer.from(hashCode(email, String(code).trim()), "hex");
  const b = Buffer.from(String(storedHash || ""), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function newCode() {
  return String(randomInt(100000, 1000000));
}

export async function getCodeRow(email) {
  const rows = await read("SELECT * FROM password_reset_codes WHERE email = $1", [email]);
  return rows[0] || null;
}

export async function saveCode(email, code) {
  await query(
    `INSERT INTO password_reset_codes (email, code_hash, expires_at, attempts, created_at)
     VALUES ($1, $2, now() + make_interval(mins => $3), 0, now())
     ON CONFLICT (email) DO UPDATE SET
       code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
       attempts = 0, created_at = EXCLUDED.created_at`,
    [email, hashCode(email, code), CODE_TTL_MINUTES]
  );
}

export async function recordFailedAttempt(email) {
  // Incremented in SQL so parallel guesses cannot all see the same count.
  await query("UPDATE password_reset_codes SET attempts = attempts + 1 WHERE email = $1", [email]);
}

export async function deleteCode(email) {
  await query("DELETE FROM password_reset_codes WHERE email = $1", [email]);
}

// Sends the code with the existing EmailJS template, from the server.
export async function sendCodeEmail(email, code) {
  const body = {
    service_id: process.env.EMAILJS_SERVICE_ID || "service_zemecne",
    template_id: process.env.EMAILJS_TEMPLATE_ID || "template_40yjuqe",
    user_id: process.env.EMAILJS_PUBLIC_KEY || "y7xRvo7Xp8BAipO4x",
    template_params: { to_email: email, otp: code },
  };
  if (process.env.EMAILJS_PRIVATE_KEY) body.accessToken = process.env.EMAILJS_PRIVATE_KEY;

  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Email service error (${res.status}): ${text}`);
  }
}
