import { NextRequest } from "next/server";
import { bootstrapFirstAdmin } from "@/server/services/admin.service";
import { bootstrapSchema } from "@/schemas/admin";
import { ok, handleApiError } from "@/lib/api-response";

/** First-time admin bootstrap. Env-gated + only works before any admin exists. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = bootstrapSchema.parse(body);
    const result = await bootstrapFirstAdmin(parsed.email);
    return ok(result, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
