import { requireAdmin } from "@/lib/admin-auth";
import { listProvidersAdmin } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    await requireAdmin();
    const providers = await listProvidersAdmin();
    return ok(providers);
  } catch (e) {
    return handleApiError(e);
  }
}
