import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { verifyAndEnableMfa } from "@/server/services/admin.service";
import { mfaVerifySchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAdmin();
    const body = await req.json().catch(() => ({}));
    const parsed = mfaVerifySchema.parse(body);
    await verifyAndEnableMfa(ctx.user.id, parsed.code);
    return ok({ enabled: true });
  } catch (e) {
    return handleApiError(e);
  }
}
