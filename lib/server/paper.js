import { TAGS, cachedRead, invalidate, toJson } from "./cache";
import { query, read } from "./db";
import { uploadFile } from "./storage";

// E-papers are kept until deleted (no retention rule).

async function saveUpload(file, folder) {
  if (!file || typeof file === "string") return file || "";
  return uploadFile(file, folder);
}

export function savePaperFile(file) {
  return saveUpload(file, "papers");
}

export function savePaperThumbnail(file) {
  return saveUpload(file, "paper-thumbnails");
}

export function getPapers() {
  return cachedRead(() => read(`SELECT * FROM papers ORDER BY "publishedAt" DESC`), ["papers-list"], {
    tags: [TAGS.papers],
  });
}

export function getPaperById(paperId) {
  const id = String(paperId);
  return cachedRead(
    async () => (await read(`SELECT * FROM papers WHERE "paperId" = $1`, [id]))[0] || null,
    ["paper-item", id],
    { tags: [TAGS.papers] }
  );
}

export async function createPaper({ date, month, year, fileUrl, thumbnailUrl, publishedAt }) {
  const rows = await query(
    `INSERT INTO papers (date, month, year, "fileUrl", "thumbnailUrl", "publishedAt")
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [date, month, year, fileUrl, thumbnailUrl, publishedAt]
  );
  invalidate(TAGS.papers);
  return toJson(rows[0]);
}
