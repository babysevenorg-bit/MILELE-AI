import { NextRequest } from "next/server";
import { adminLogin } from "@/server/services/admin.service";
import { adminLoginSchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = adminLoginSchema.parse(body);
    const result = await adminLogin(parsed);
    if (result.mfaRequired) {
      return ok({ mfaRequired: true, user: result.user }, 200);
    }
    return ok({ mfaRequired: false, user: result.user, token: result.token });
  } catch (e) {
    return handleApiError(e);
  }
}
