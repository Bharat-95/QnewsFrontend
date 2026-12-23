import { compressImage } from "./compressImage";

// Uploads a file straight from the browser to Cloudflare R2 through a
// short-lived signed URL issued by our backend (staff only), and returns the
// file's public URL. `folder` is one of: news-images, video-thumbnails,
// papers, paper-thumbnails, greetings.
export async function uploadFile(inputFile, { folder }) {
  if (!inputFile) {
    throw new Error("No file provided for upload");
  }

  // Images are resized/compressed (never cropped); PDFs and other files pass through.
  const file = await compressImage(inputFile);
  const contentType = file.type || "application/octet-stream";

  // The auth client adds the staff login token to this request.
  const signRes = await fetch("/api/storage/sign-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder, fileName: file.name || "file", contentType, size: file.size }),
  });

  const signed = await signRes.json().catch(() => null);
  if (!signRes.ok || !signed?.uploadUrl) {
    throw new Error(signed?.message || `Could not start upload (${signRes.status})`);
  }

  // Content-Type must match what was signed; the browser sets Content-Length itself.
  const res = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Upload failed (${res.status}): ${text}`);
  }

  return signed.publicUrl;
}
