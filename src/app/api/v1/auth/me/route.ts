import { getAuthContext } from "@/lib/session";
import { shapeAuthUser } from "@/server/services/auth.service";
import { ok, err, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await getAuthContext();
    if (!ctx) return err("UNAUTHORIZED", "Not authenticated", 401);
    const user = await shapeAuthUser(ctx.user.id);
    return ok(user);
  } catch (e) {
    return handleApiError(e);
  }
}
