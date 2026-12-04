import { NextRequest } from "next/server";
import { login } from "@/server/services/auth.service";
import { loginSchema } from "@/schemas";
import { ok, err, handleApiError } from "@/lib/api-response";
import { apiRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = loginSchema.parse(body);
    const rl = apiRateLimit(parsed.email.toLowerCase(), "auth");
    if (!rl.ok)
      return err("RATE_LIMITED", "Too many login attempts. Try again shortly.", 429);
    const result = await login(parsed);
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}
