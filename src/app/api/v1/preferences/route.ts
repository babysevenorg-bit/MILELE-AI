import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { updatePreferencesSchema } from "@/schemas";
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
    const parsed = updatePreferencesSchema.parse(body);

    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === undefined) continue;
      if (k === "accessibility") patch.accessibility = JSON.stringify(v);
      else patch[k] = v;
    }

    if (Object.keys(patch).length > 0) {
      await db.userPreferences.upsert({
        where: { userId: ctx.user.id },
        update: patch,
        create: { userId: ctx.user.id, ...patch },
      });
    }

    const user = await shapeAuthUser(ctx.user.id);
    return ok(user);
  } catch (e) {
    return handleApiError(e);
  }
}
