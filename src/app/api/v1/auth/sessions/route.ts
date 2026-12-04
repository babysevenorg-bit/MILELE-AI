import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { listSessions, revokeSession } from "@/server/services/auth.service";
import { ok, err, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await requireUser();
    const sessions = await listSessions(ctx.user.id);
    // mark current
    const current = sessions.find((s) => s.id === ctx.session.id);
    if (current) current.current = true;
    return ok(sessions);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return err("VALIDATION_ERROR", "Missing session id", 422);

    // Prevent revoking the current session here (use logout for that)
    if (id === ctx.session.id) {
      return err("BAD_REQUEST", "Use /auth/logout to end the current session", 400);
    }
    await revokeSession(ctx.user.id, id);
    return ok({ revoked: true });
  } catch (e) {
    return handleApiError(e);
  }
}
