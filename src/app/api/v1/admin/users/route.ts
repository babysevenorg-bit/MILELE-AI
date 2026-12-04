import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listUsersAdmin } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const q = req.nextUrl.searchParams.get("q") || undefined;
    const users = await listUsersAdmin(q);
    return ok(users);
  } catch (e) {
    return handleApiError(e);
  }
}
