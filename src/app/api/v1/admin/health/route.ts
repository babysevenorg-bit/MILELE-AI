import { requireAdmin } from "@/lib/admin-auth";
import { getSystemHealth } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    await requireAdmin();
    const health = await getSystemHealth();
    return ok(health);
  } catch (e) {
    return handleApiError(e);
  }
}
