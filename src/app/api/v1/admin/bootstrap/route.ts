import { NextRequest } from "next/server";
import { adminBootstrapAvailable, adminLogin, bootstrapFirstAdmin } from "@/server/services/admin.service";
import { bootstrapSchema } from "@/schemas/admin";
import { err, ok, handleApiError } from "@/lib/api-response";
import { apiRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** The setup link is shown only while an allowlisted first admin can be created. */
export async function GET() {
  try {
    return ok({ available: await adminBootstrapAvailable() });
  } catch (e) {
    return handleApiError(e);
  }
}

/** Create the allowlisted first admin once, then establish its admin session. */
export async function POST(req: NextRequest) {
  try {
    const rl = apiRateLimit("admin-bootstrap", "auth");
    if (!rl.ok) {
      return err("RATE_LIMITED", "Too many setup attempts. Try again shortly.", 429);
    }
    const body = await req.json().catch(() => ({}));
    const parsed = bootstrapSchema.parse(body);
    await bootstrapFirstAdmin(parsed);
    const session = await adminLogin({ email: parsed.email, password: parsed.password });
    return ok(session, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
