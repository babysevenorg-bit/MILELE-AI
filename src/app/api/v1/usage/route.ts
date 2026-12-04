import { requireUser } from "@/lib/session";
import { getUsage } from "@/server/services/usage.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await requireUser();
    const usage = await getUsage(ctx.user.id);
    return ok(usage);
  } catch (e) {
    return handleApiError(e);
  }
}
