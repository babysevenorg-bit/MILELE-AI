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
    // Skip is allowed: country/language optional. Use a default region for meta only.
    const country = parsed.country || null;
    const meta = country ? countryMeta(country) : {
      currency: "USD",
      locale: "en-US",
      timezone: "UTC",
      suggestedLanguages: ["en"],
    };

    await db.userProfile.upsert({
      where: { userId: ctx.user.id },
      update: {
        country,
        language: parsed.language || null,
        currency: parsed.currency || meta.currency,
        timezone: parsed.timezone || meta.timezone,
        locale: parsed.locale || meta.locale,
        onboarded: true,
      },
      create: {
        userId: ctx.user.id,
        country,
        language: parsed.language || null,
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
