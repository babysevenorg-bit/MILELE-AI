import { logout } from "@/server/services/auth.service";
import { getAuthContext } from "@/lib/session";
import { ok, handleApiError } from "@/lib/api-response";

export async function POST() {
  try {
    const ctx = await getAuthContext();
    await logout(ctx?.session.id);
    return ok({ loggedOut: true });
  } catch (e) {
    return handleApiError(e);
  }
}
