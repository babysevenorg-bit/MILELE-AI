import { requireAdmin } from "@/lib/admin-auth";
import { getDashboardStats } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    await requireAdmin();
    const stats = await getDashboardStats();
    return ok(stats);
  } catch (e) {
    return handleApiError(e);
  }
}
