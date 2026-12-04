import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { listDownloads, completeDownload } from "@/server/services/discovery.service";
import { ok, handleApiError } from "@/lib/api-response";

/** A user's download history. */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const limit = Number(req.nextUrl.searchParams.get("limit")) || 20;
    const rows = await listDownloads(ctx.user.id, limit);
    return ok(rows);
  } catch (e) {
    return handleApiError(e);
  }
}

/** Mark a download as completed (best-effort). */
export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return ok({ ok: false });
    await completeDownload(ctx.user.id, id);
    return ok({ completed: true });
  } catch (e) {
    return handleApiError(e);
  }
}
