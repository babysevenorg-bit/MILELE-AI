import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { updateProfileSchema } from "@/schemas";
import { db } from "@/lib/db";
import { shapeAuthUser } from "@/server/services/auth.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await requireUser();
    const user = await shapeAuthUser(ctx.user.id);
    return ok(user);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = updateProfileSchema.parse(body);

    if (parsed.name !== undefined || parsed.image !== undefined) {
      await db.user.update({
        where: { id: ctx.user.id },
        data: {
          ...(parsed.name !== undefined ? { name: parsed.name } : {}),
          ...(parsed.image !== undefined ? { image: parsed.image || null } : {}),
        },
      });
    }

    const profilePatch: Record<string, unknown> = {};
    if (parsed.displayName !== undefined) profilePatch.displayName = parsed.displayName;
    if (parsed.bio !== undefined) profilePatch.bio = parsed.bio;
    if (Object.keys(profilePatch).length > 0) {
      await db.userProfile.upsert({
        where: { userId: ctx.user.id },
        update: profilePatch,
        create: { userId: ctx.user.id, ...profilePatch },
      });
    }

    const user = await shapeAuthUser(ctx.user.id);
    return ok(user);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE() {
  try {
    const ctx = await requireUser();
    // Soft-delete: mark status deleted + revoke all sessions.
    await db.user.update({
      where: { id: ctx.user.id },
      data: { status: "deleted" },
    });
    await db.session.updateMany({
      where: { userId: ctx.user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return ok({ deleted: true });
  } catch (e) {
    return handleApiError(e);
  }
}
