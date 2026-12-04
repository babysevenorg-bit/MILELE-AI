import { requireAdmin } from "@/lib/admin-auth";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await requireAdmin();
    return ok({
      id: ctx.user.id,
      email: ctx.user.email,
      name: ctx.user.name,
      role: ctx.user.role,
      adminRole: ctx.adminRole,
    });
  } catch (e) {
    return handleApiError(e);
  }
}
