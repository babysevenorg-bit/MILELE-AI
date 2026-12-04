import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSettings, setSetting } from "@/server/services/admin.service";
import { setSettingSchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    await requireAdmin();
    return ok(await getSettings());
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAdmin();
    const body = await req.json().catch(() => ({}));
    const parsed = setSettingSchema.parse(body);
    const result = await setSetting(ctx.user.id, parsed.key, parsed.value);
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}
