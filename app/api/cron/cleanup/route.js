import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { NO_STORE_HEADERS } from "@/lib/server/cache";
import { runCleanup } from "@/lib/server/retention";

// Called by Vercel Cron (see vercel.json). Vercel sends
// "Authorization: Bearer <CRON_SECRET>", so nobody else can trigger it.
function authorized(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req) {
  if (!authorized(req)) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }
  try {
    const deleted = await runCleanup();
    return NextResponse.json({ success: true, deleted }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("Cleanup cron failed:", error);
    return NextResponse.json({ success: false, message: "Cleanup failed" }, { status: 500 });
  }
}
