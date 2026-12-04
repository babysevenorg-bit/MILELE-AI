import { db } from "@/lib/db";
import { hashPassword, verifyPassword, generateSessionToken, hashToken } from "@/lib/crypto";
import { setSessionCookie, clearSessionCookie } from "@/lib/session";
import { getClientIp, getUserAgent, detectPlatform } from "@/lib/client-info";
import type { AuthUser } from "@/types";
import { AuthError } from "@/lib/session";
import { apiRateLimit } from "@/lib/rate-limit";

const SESSION_MAX_AGE_DAYS = 30;
const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;

export async function shapeAuthUser(userId: string): Promise<AuthUser> {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { profile: true, preferences: true },
  });
  if (!user) throw new AuthError("User not found", 404);

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    image: user.image,
    emailVerified: user.emailVerified?.toISOString() ?? null,
    profile: user.profile
      ? {
          displayName: user.profile.displayName,
          country: user.profile.country,
          language: user.profile.language,
          currency: user.profile.currency,
          timezone: user.profile.timezone,
          locale: user.profile.locale,
          onboarded: user.profile.onboarded,
        }
      : null,
    preferences: user.preferences
      ? {
          theme: user.preferences.theme,
          defaultProvider: user.preferences.defaultProvider,
          defaultModel: user.preferences.defaultModel,
          responsePreference: user.preferences.responsePreference,
          conversationStorage: user.preferences.conversationStorage,
          accountPrivacy: user.preferences.accountPrivacy,
          emailNotifications: user.preferences.emailNotifications,
          productNotifications: user.preferences.productNotifications,
        }
      : null,
  };
}

async function createSession(userId: string): Promise<string> {
  const token = generateSessionToken();
  const platform = await detectPlatform();
  const ip = await getClientIp();
  const userAgent = await getUserAgent();
  await db.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      platform,
      ip,
      userAgent,
      expiresAt: new Date(Date.now() + SESSION_MAX_AGE_MS),
    },
  });
  await setSessionCookie(token);
  return token;
}

export async function signup(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string }> {
  const rl = apiRateLimit(input.email.toLowerCase(), "auth");
  if (!rl.ok) throw new AuthError("Too many attempts. Try again shortly.", 429);

  const email = input.email.toLowerCase().trim();
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    throw new AuthError("An account with this email already exists.", 409);
  }

  const user = await db.user.create({
    data: {
      email,
      name: input.name.trim(),
      passwordHash: hashPassword(input.password),
      emailVerified: null,
      role: "user",
      status: "active",
      profile: { create: { onboarded: false } },
      preferences: { create: {} },
      accounts: {
        create: { provider: "credentials", providerAccountId: email },
      },
    },
  });

  const token = await createSession(user.id);
  return { user: await shapeAuthUser(user.id), token };
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string }> {
  const rl = apiRateLimit(input.email.toLowerCase(), "auth");
  if (!rl.ok) throw new AuthError("Too many attempts. Try again shortly.", 429);

  const email = input.email.toLowerCase().trim();
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    throw new AuthError("Invalid email or password.", 401);
  }
  if (user.status !== "active") {
    throw new AuthError("This account is not active.", 403);
  }
  if (!verifyPassword(input.password, user.passwordHash)) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const token = await createSession(user.id);
  return { user: await shapeAuthUser(user.id), token };
}

export async function logout(currentSessionId?: string): Promise<void> {
  if (currentSessionId) {
    await db.session.update({
      where: { id: currentSessionId },
      data: { revokedAt: new Date() },
    }).catch(() => {});
  }
  await clearSessionCookie();
}

export async function revokeSession(userId: string, sessionId: string) {
  const s = await db.session.findUnique({ where: { id: sessionId } });
  if (!s || s.userId !== userId) {
    throw new AuthError("Session not found", 404);
  }
  await db.session.update({
    where: { id: sessionId },
    data: { revokedAt: new Date() },
  });
}

export async function listSessions(userId: string) {
  const sessions = await db.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  return sessions.map((s) => ({
    id: s.id,
    platform: s.platform,
    ip: s.ip,
    userAgent: s.userAgent,
    createdAt: s.createdAt.toISOString(),
    expiresAt: s.expiresAt.toISOString(),
    current: false, // caller can mark
  }));
}
