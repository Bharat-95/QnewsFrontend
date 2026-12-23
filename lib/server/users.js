import { buildSet, query, read } from "./db";

export const VALID_ROLES = new Set(["User", "Employee", "Admin", "SuperAdmin"]);

// Every column a client may see. "passwordHash" is deliberately never selected
// outside findUserForSignIn. `id` is also exposed as "authUserId", the name the
// old Supabase profile rows used.
export const USER_PUBLIC_COLUMNS = `id, id AS "authUserId", qnews, "firstName", "lastName", "phoneNumber",
  role, status, "createdAt", "updatedAt"`;

export const normalizeEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");

export async function findUserById(id) {
  const rows = await read(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);
  return rows[0] || null;
}

export async function findUserByEmail(email) {
  const rows = await read(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE qnews = $1`, [normalizeEmail(email)]);
  return rows[0] || null;
}

/** Includes the password hash. Only for checking a password. */
export async function findUserForSignIn(email) {
  const rows = await read(`SELECT ${USER_PUBLIC_COLUMNS}, "passwordHash" FROM users WHERE qnews = $1`, [
    normalizeEmail(email),
  ]);
  return rows[0] || null;
}

export async function listUsers() {
  return read(`SELECT ${USER_PUBLIC_COLUMNS} FROM users ORDER BY "createdAt" DESC`);
}

export class EmailTakenError extends Error {
  constructor() {
    super("User already registered");
    this.status = 422;
  }
}

export async function createUser({ email, passwordHash, firstName = "", lastName = "", phoneNumber = "", role = "User" }) {
  try {
    const rows = await query(
      `INSERT INTO users (qnews, "passwordHash", "firstName", "lastName", "phoneNumber", role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${USER_PUBLIC_COLUMNS}`,
      [normalizeEmail(email), passwordHash, String(firstName), String(lastName), String(phoneNumber), role]
    );
    return rows[0];
  } catch (error) {
    if (error?.code === "23505") throw new EmailTakenError(); // unique_violation
    throw error;
  }
}

export async function updateUserByEmail(email, patch, allowedColumns) {
  const { clause, values } = buildSet(patch, allowedColumns, 2);
  if (!clause) return findUserByEmail(email);
  const rows = await query(
    `UPDATE users SET ${clause}, "updatedAt" = now() WHERE qnews = $1 RETURNING ${USER_PUBLIC_COLUMNS}`,
    [normalizeEmail(email), ...values]
  );
  return rows[0] || null;
}

export async function setPassword(userId, passwordHash) {
  await query(`UPDATE users SET "passwordHash" = $2, "updatedAt" = now() WHERE id = $1`, [userId, passwordHash]);
}

/** Deletes the account; its refresh tokens go with it (ON DELETE CASCADE). */
export async function deleteUserByEmail(email) {
  await query("DELETE FROM users WHERE qnews = $1", [normalizeEmail(email)]);
}

/** The `user` object the sign-in and sign-up endpoints have always returned. */
export function sessionUser(profile) {
  return {
    email: profile.qnews,
    role: profile.role,
    firstName: profile.firstName,
    lastName: profile.lastName,
  };
}
