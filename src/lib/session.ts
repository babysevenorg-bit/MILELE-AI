import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/crypto";
import type { User, Session } from "@prisma/client";

export const SESSION_COOKIE = "milele_session";
const SESSION_MAX_AGE_DAYS = 30;
const SESSION_MAX_AGE = SESSION_MAX_AGE_DAYS * 24 * 60 * 60;

export type SafeUser = Pick<
  User,
  "id" | "email" | "name" | "role" | "status" | "image" | "emailVerified"
>;

export type AuthContext = {
  user: SafeUser;
  session: Session;
  platform: "web" | "android" | "ios";
};

function toSafeUser(u: User): SafeUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    image: u.image,
    emailVerified: u.emailVerified,
  };
}

/** Resolve the current session from cookie (web) or Bearer header (mobile). */
export async function getAuthContext(): Promise<AuthContext | null> {
  let token: string | undefined;

  // 1. Web: httpOnly cookie
  const cookieStore = await cookies();
  token = cookieStore.get(SESSION_COOKIE)?.value;

  // 2. Mobile / API: Authorization: Bearer <token>
  if (!token) {
    const h = await headers();
    const auth = h.get("authorization") || h.get("Authorization");
    if (auth?.toLowerCase().startsWith("bearer ")) {
      token = auth.slice(7).trim();
    }
  }

  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });

  if (!session) return null;
  if (session.revokedAt) return null;
  if (session.expiresAt.getTime() < Date.now()) return null;
  if (session.user.status !== "active") return null;

  return {
    user: toSafeUser(session.user),
    session,
    platform: (session.platform as "web" | "android" | "ios") || "web",
  };
}

/** Require an authenticated user; throws a structured error otherwise. */
export async function requireUser(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new AuthError("Unauthorized", 401);
  }
  return ctx;
}

/** Require an admin user. */
export async function requireAdmin(): Promise<AuthContext> {
  const ctx = await requireUser();
  if (ctx.user.role !== "admin") {
    throw new AuthError("Forbidden", 403);
  }
  return ctx;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
    this.name = "AuthError";
  }
}

/** Set the session cookie (web). Called from route handlers. */
export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** Clear the session cookie (web). */
export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export const SESSION_COOKIE_MAX_AGE = SESSION_MAX_AGE;
