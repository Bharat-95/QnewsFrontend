import { buildSet, query } from "./db";
import { deleteFilesByUrl, keyFromPublicUrl } from "./storage";
import { TAGS, invalidate } from "./cache";

// Staff profiles (reporters, editors) used as the byline on news. They are not
// login accounts. Reads go straight to the database: only staff pages use them.

const EDITABLE = ["nameEn", "nameTe", "designation", "area", "district", "phone", "photo", "active"];
const LIMITS = { nameEn: 80, nameTe: 80, designation: 60, area: 80, district: 40, phone: 20 };

export class StaffValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

// Cleans and checks a create/update body. `partial` allows missing fields (updates).
export function validateStaff(input, { partial = false } = {}) {
  const out = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    if (input?.[field] === undefined) continue;
    const value = String(input[field] ?? "").replace(/\s+/g, " ").trim();
    if (value.length > max) throw new StaffValidationError(`${field} must be at most ${max} characters`);
    out[field] = value;
  }
  if (!partial || out.nameEn !== undefined) {
    if (!out.nameEn) throw new StaffValidationError("Name (English) is required");
  }
  if (out.phone && !/^\+?[0-9 ()-]{6,20}$/.test(out.phone)) {
    throw new StaffValidationError("Phone number is not valid");
  }
  if (input?.photo !== undefined) {
    const photo = String(input.photo || "").trim();
    // Only photos uploaded to our own bucket's staff folder.
    if (photo && !keyFromPublicUrl(photo)?.startsWith("staff-photos/")) {
      throw new StaffValidationError("Photo must be uploaded through the staff page");
    }
    out.photo = photo;
  }
  if (input?.active !== undefined) out.active = Boolean(input.active);
  return out;
}

const toJson = (row) => (row ? JSON.parse(JSON.stringify(row)) : null);

export async function listStaff({ activeOnly = false } = {}) {
  const rows = await query(
    `SELECT * FROM staff ${activeOnly ? "WHERE active" : ""} ORDER BY active DESC, lower("nameEn")`
  );
  return rows.map(toJson);
}

export async function getStaffById(staffId) {
  if (!isUuid(staffId)) return null;
  const rows = await query(`SELECT * FROM staff WHERE "staffId" = $1`, [staffId]);
  return toJson(rows[0]);
}

export async function createStaff(input) {
  const s = validateStaff(input);
  const rows = await query(
    `INSERT INTO staff ("nameEn", "nameTe", designation, area, district, phone, photo, active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [s.nameEn, s.nameTe || "", s.designation || "", s.area || "", s.district || "", s.phone || "", s.photo || "", s.active ?? true]
  );
  return toJson(rows[0]);
}

export async function updateStaff(staffId, input) {
  if (!isUuid(staffId)) return null;
  const before = await getStaffById(staffId);
  if (!before) return null;
  const patch = validateStaff(input, { partial: true });
  const { clause, values } = buildSet(patch, EDITABLE, 2);
  if (!clause) return before;
  const rows = await query(
    `UPDATE staff SET ${clause}, "updatedAt" = now() WHERE "staffId" = $1 RETURNING *`,
    [staffId, ...values]
  );
  // A replaced photo is removed unless an article still shows it.
  if (patch.photo !== undefined && before.photo && before.photo !== patch.photo) {
    await deletePhotoIfUnused(before.photo);
  }
  return toJson(rows[0]);
}

export async function deleteStaff(staffId) {
  if (!isUuid(staffId)) return false;
  const rows = await query(`DELETE FROM staff WHERE "staffId" = $1 RETURNING photo`, [staffId]);
  if (!rows.length) return false;
  // Their articles' "staffId" was just cleared; drop cached copies.
  invalidate(TAGS.news);
  if (rows[0].photo) await deletePhotoIfUnused(rows[0].photo);
  return true;
}

async function deletePhotoIfUnused(photo) {
  try {
    const used = await query(
      `SELECT 1 FROM staff WHERE photo = $1
       UNION ALL SELECT 1 FROM news WHERE reporter->>'photo' = $1 LIMIT 1`,
      [photo]
    );
    // Still on a live article: the nightly cleanup deletes those articles
    // within 7 days; the photo is then left over, which is cheap and harmless.
    if (!used.length) await deleteFilesByUrl([photo]);
  } catch (error) {
    console.error("Failed to delete staff photo:", error?.message || error);
  }
}

// The byline copied onto an article when it is added.
export function reporterSnapshot(staff) {
  return {
    staffId: staff.staffId,
    nameEn: staff.nameEn,
    nameTe: staff.nameTe,
    designation: staff.designation,
    area: staff.area,
    district: staff.district,
    photo: staff.photo,
  };
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ""));
}
