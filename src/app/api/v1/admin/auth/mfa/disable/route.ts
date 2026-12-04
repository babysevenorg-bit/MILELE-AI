import { requireAdmin } from "@/lib/admin-auth";
import { disableMfa } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function POST() {
  try {
    const ctx = await requireAdmin();
    await disableMfa(ctx.user.id);
    return ok({ disabled: true });
  } catch (e) {
    return handleApiError(e);
  }
}
