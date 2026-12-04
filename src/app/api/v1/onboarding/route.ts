import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { onboardingSchema } from "@/schemas";
import { countryMeta } from "@/lib/countries";
import { db } from "@/lib/db";
import { shapeAuthUser } from "@/server/services/auth.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = onboardingSchema.parse(body);
    const meta = countryMeta(parsed.country);

    await db.userProfile.upsert({
      where: { userId: ctx.user.id },
      update: {
        country: parsed.country,
        language: parsed.language,
        currency: parsed.currency || meta.currency,
        timezone: parsed.timezone || meta.timezone,
        locale: parsed.locale || meta.locale,
        onboarded: true,
      },
      create: {
        userId: ctx.user.id,
        country: parsed.country,
        language: parsed.language,
        currency: parsed.currency || meta.currency,
        timezone: parsed.timezone || meta.timezone,
        locale: parsed.locale || meta.locale,
        onboarded: true,
      },
    });

    const user = await shapeAuthUser(ctx.user.id);
    return ok(user);
  } catch (e) {
    return handleApiError(e);
  }
}
