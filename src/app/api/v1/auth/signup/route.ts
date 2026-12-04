import { NextRequest } from "next/server";
import { signup } from "@/server/services/auth.service";
import { signupSchema } from "@/schemas";
import { ok, err, handleApiError } from "@/lib/api-response";
import { apiRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const rl = apiRateLimit("signup", "auth");
    if (!rl.ok)
      return err("RATE_LIMITED", "Too many signups. Try again shortly.", 429);
    const body = await req.json().catch(() => ({}));
    const parsed = signupSchema.parse(body);
    const result = await signup(parsed);
    return ok(result, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
