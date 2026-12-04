import { requireAdmin } from "@/lib/admin-auth";
import { startMfaEnrollment } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function POST() {
  try {
    const ctx = await requireAdmin();
    const result = await startMfaEnrollment(ctx.user.id);
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}
