import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { upsertCloudModel } from "@/server/services/admin.service";
import { modelUpdateSchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

type Params = { params: Promise<{ key: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireAdmin();
    const { key } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = modelUpdateSchema.parse(body);
    const result = await upsertCloudModel(ctx.user.id, parsed.providerKey, key, parsed);
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}
