import { requireAdmin } from "@/lib/admin-auth";
import { listCloudModelsAdmin } from "@/server/services/admin.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    await requireAdmin();
    const models = await listCloudModelsAdmin();
    return ok(models);
  } catch (e) {
    return handleApiError(e);
  }
}
