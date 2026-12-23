import { NextResponse } from "next/server";
import { ROLES, errorResponse, requireAuth } from "@/lib/server/auth";
import { uploadFile } from "@/lib/server/storage";

export async function POST(req) {
  try {
    await requireAuth(req, { roles: ROLES.STAFF });
    const formData = await req.formData();
    const file = formData.get("file") || formData.get("media") || formData.get("image");

    if (!file || typeof file === "string") {
      return NextResponse.json({ message: "No file provided" }, { status: 400 });
    }

    const url = await uploadFile(file, "greetings");
    return NextResponse.json({ success: true, url });
  } catch (error) {
    return errorResponse(error, "Upload failed");
  }
}
