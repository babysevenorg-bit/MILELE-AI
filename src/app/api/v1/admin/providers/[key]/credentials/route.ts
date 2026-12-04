import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { saveProviderCredential, revokeProviderCredential } from "@/server/services/admin.service";
import { saveCredentialSchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

type Params = { params: Promise<{ key: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireAdmin();
    const { key } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = saveCredentialSchema.parse(body);
    const result = await saveProviderCredential(ctx.user.id, key, parsed.apiKey);
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireAdmin();
    const { key } = await params;
    const credId = req.nextUrl.searchParams.get("id");
    if (!credId) return ok({ error: "Missing credential id" }, 422);
    await revokeProviderCredential(ctx.user.id, credId);
    return ok({ revoked: true });
  } catch (e) {
    return handleApiError(e);
  }
}
