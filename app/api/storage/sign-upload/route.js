import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { NO_STORE_HEADERS } from "@/lib/server/cache";
import { FOLDERS, createUploadUrl } from "@/lib/server/storage";

// Issues a short-lived signed URL the browser uploads one file to, straight to
// R2 (large PDFs never pass through our server). Staff only; the folder, file
// type and exact size are checked here and locked into the signature.
export async function POST(req) {
  try {
    await requireAuth(req, { roles: ROLES.STAFF });

    const { folder, bucket, fileName, contentType, size } = await req.json().catch(() => ({}));
    // Older pages send `bucket`; the folder names are the same as the old bucket names.
    const target = FOLDERS[folder] ? folder : bucket;

    const { uploadUrl, publicUrl } = await createUploadUrl({ folder: target, fileName, contentType, size });
    return NextResponse.json({ uploadUrl, publicUrl }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return errorResponse(error, "Upload signing failed");
  }
}
