import { NextRequest } from "next/server";
import { discoverRecent } from "@/server/services/discovery.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const limit = Number(req.nextUrl.searchParams.get("limit")) || 12;
    const recent = await discoverRecent(limit);
    return ok(recent);
  } catch (e) {
    return handleApiError(e);
  }
}
