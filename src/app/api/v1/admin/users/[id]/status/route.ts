import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { setUserStatus } from "@/server/services/admin.service";
import { userStatusSchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = userStatusSchema.parse(body);
    const result = await setUserStatus(ctx.user.id, id, parsed.status);
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}
