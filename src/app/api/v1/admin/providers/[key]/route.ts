import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { upsertProviderConfig } from "@/server/services/admin.service";
import { providerUpdateSchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

type Params = { params: Promise<{ key: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireAdmin();
    const { key } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = providerUpdateSchema.parse(body);
    const result = await upsertProviderConfig(ctx.user.id, key, parsed);
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}
