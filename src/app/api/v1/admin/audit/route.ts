import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listAuditLogs } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const action = req.nextUrl.searchParams.get("action") || undefined;
    const limit = Number(req.nextUrl.searchParams.get("limit")) || 100;
    const logs = await listAuditLogs({ action, limit });
    return ok(logs);
  } catch (e) {
    return handleApiError(e);
  }
}
