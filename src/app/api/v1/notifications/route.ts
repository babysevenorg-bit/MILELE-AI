import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await requireUser();
    const notifs = await db.notification.findMany({
      where: { userId: ctx.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return ok(
      notifs.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        type: n.type,
        read: n.read,
        createdAt: n.createdAt.toISOString(),
      }))
    );
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await req.json().catch(() => ({}));
    const { id, read } = body as { id?: string; read?: boolean };
    if (!id) return ok({ ok: true });
    await db.notification.updateMany({
      where: { id, userId: ctx.user.id },
      data: { read: Boolean(read) },
    });
    return ok({ updated: true });
  } catch (e) {
    return handleApiError(e);
  }
}
