import { DeleteObjectsCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// File storage on Cloudflare R2 (S3-compatible, no egress fees).
//
// One bucket, one folder (key prefix) per kind of file. The bucket is served
// publicly from R2_PUBLIC_BASE_URL (a custom domain such as
// https://media.qgroupmedia.com, or the bucket's r2.dev URL while testing), so
// the URLs saved in the database are plain public URLs.
//
// R2 lifecycle rules on the bucket delete news-images/ and video-thumbnails/
// objects after 7 days as a safety net; see docs/SETUP.md.

const MB = 1024 * 1024;

// What may be uploaded to each folder. Anything else is rejected.
export const FOLDERS = {
  "news-images": { types: /^image\/(jpeg|png|webp|gif)$/, maxBytes: 10 * MB },
  "video-thumbnails": { types: /^image\/(jpeg|png|webp)$/, maxBytes: 10 * MB },
  "paper-thumbnails": { types: /^image\/(jpeg|png|webp)$/, maxBytes: 10 * MB },
  papers: { types: /^application\/pdf$/, maxBytes: 100 * MB },
  "staff-photos": { types: /^image\/(jpeg|png|webp)$/, maxBytes: 5 * MB },
  greetings: { types: /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/, maxBytes: 50 * MB },
};

const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

export class StorageValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

let client = null;
function s3() {
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env("R2_ACCESS_KEY_ID"),
        secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
      },
      // https://<account>.r2.cloudflarestorage.com/<bucket>/<key>: works for every bucket name.
      forcePathStyle: true,
      // R2 does not support the SDK's default CRC32 checksums on presigned uploads.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }
  return client;
}

function publicBaseUrl() {
  return env("R2_PUBLIC_BASE_URL").replace(/\/+$/, "");
}

function safeName(fileName) {
  const base = String(fileName || "file")
    .replace(/\.[^.]*$/, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .toLowerCase()
    .slice(0, 80);
  return base || "file";
}

/** Checks folder, type and size, and returns a fresh, unguessable object key. */
export function validateUpload({ folder, fileName, contentType, size }) {
  const rules = FOLDERS[folder];
  if (!rules) throw new StorageValidationError("Invalid upload folder");

  const type = String(contentType || "").toLowerCase();
  if (!rules.types.test(type)) throw new StorageValidationError(`File type ${type || "unknown"} is not allowed here`);

  const bytes = Number(size);
  if (!Number.isInteger(bytes) || bytes <= 0) throw new StorageValidationError("File size is required");
  if (bytes > rules.maxBytes) {
    throw new StorageValidationError(`File is too large (max ${Math.round(rules.maxBytes / MB)} MB)`);
  }

  const key = `${folder}/${Date.now()}-${crypto.randomUUID()}-${safeName(fileName)}.${EXTENSIONS[type]}`;
  return { key, contentType: type, size: bytes };
}

export function publicUrlFor(key) {
  return `${publicBaseUrl()}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * A short-lived URL the browser can PUT one file to. Content type and exact
 * byte length are part of the signature, so the URL cannot be reused for a
 * different or bigger file.
 */
export async function createUploadUrl({ folder, fileName, contentType, size }) {
  const upload = validateUpload({ folder, fileName, contentType, size });
  const command = new PutObjectCommand({
    Bucket: env("R2_BUCKET"),
    Key: upload.key,
    ContentType: upload.contentType,
    ContentLength: upload.size,
  });
  const uploadUrl = await getSignedUrl(s3(), command, {
    expiresIn: 10 * 60,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
  return { uploadUrl, publicUrl: publicUrlFor(upload.key), key: upload.key };
}

/** Server-side upload of a File/Blob from a multipart form. Returns its public URL. */
export async function uploadFile(file, folder) {
  const upload = validateUpload({
    folder,
    fileName: file.name,
    contentType: file.type,
    size: file.size,
  });
  await s3().send(
    new PutObjectCommand({
      Bucket: env("R2_BUCKET"),
      Key: upload.key,
      ContentType: upload.contentType,
      Body: Buffer.from(await file.arrayBuffer()),
    })
  );
  return publicUrlFor(upload.key);
}

/** Returns the object key for one of our public URLs, or null for any other URL (YouTube etc.). */
export function keyFromPublicUrl(fileUrl) {
  if (!fileUrl || typeof fileUrl !== "string") return null;
  const base = `${publicBaseUrl()}/`;
  if (!fileUrl.startsWith(base)) return null;
  const key = fileUrl
    .slice(base.length)
    .split(/[?#]/)[0]
    .split("/")
    .map((part) => decodeURIComponent(part))
    .join("/");
  return FOLDERS[key.split("/")[0]] ? key : null;
}

/**
 * Deletes the objects behind the given URLs; URLs that are not ours are skipped.
 * Returns how many objects were deleted. Missing objects count as deleted.
 */
export async function deleteFilesByUrl(urls) {
  const keys = [...new Set((urls || []).map(keyFromPublicUrl).filter(Boolean))];
  let deleted = 0;
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    const result = await s3().send(
      new DeleteObjectsCommand({
        Bucket: env("R2_BUCKET"),
        Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
      })
    );
    if (result.Errors?.length) {
      console.error("R2 delete errors:", result.Errors.map((e) => `${e.Key}: ${e.Code}`).join(", "));
    }
    deleted += batch.length - (result.Errors?.length || 0);
  }
  return deleted;
}
