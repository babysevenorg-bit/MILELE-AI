import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getAuthContext, AuthError, type AuthContext } from "@/lib/session";

export type AdminRole = "admin" | "super_admin";

export type AdminContext = AuthContext & {
  adminRole: AdminRole;
};

/** Require an authenticated admin (role "admin" or "super_admin"). */
export async function requireAdmin(): Promise<AdminContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new AuthError("Unauthorized", 401);
  }
  if (ctx.user.role !== "admin" && ctx.user.role !== "super_admin") {
    // Record the denied attempt (no sensitive data).
    await audit({
      actorUserId: ctx.user.id,
      action: "admin.access.denied",
      success: false,
      metadata: { path: "unknown" },
    }).catch(() => {});
    throw new AuthError("Forbidden", 403);
  }
  return { ...ctx, adminRole: ctx.user.role as AdminRole };
}

/** Require a super admin (role "super_admin"). */
export async function requireSuperAdmin(): Promise<AdminContext> {
  const ctx = await requireAdmin();
  if (ctx.user.role !== "super_admin") {
    throw new AuthError("Super admin required", 403);
  }
  return ctx;
}

/** Write an audit log entry. Non-sensitive metadata only. */
export async function audit(input: {
  actorUserId?: string | null;
  action: string;
  resourceType?: string;
  resourceId?: string;
  success?: boolean;
  metadata?: Record<string, unknown>;
  correlationId?: string;
}): Promise<void> {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    null;
  const userAgent = h.get("user-agent") || null;
  const correlationId =
    input.correlationId || h.get("x-request-id") || cryptoRandom();

  await db.auditLog.create({
    data: {
      actorUserId: input.actorUserId || null,
      action: input.action,
      resourceType: input.resourceType || null,
      resourceId: input.resourceId || null,
      success: input.success ?? true,
      metadata: input.metadata ? safeStringify(input.metadata) : null,
      ip,
      userAgent,
      correlationId,
    },
  });
}

/** Audit with the admin context (auto-fills actorUserId). */
export async function auditAsAdmin(
  ctx: AdminContext,
  input: {
    action: string;
    resourceType?: string;
    resourceId?: string;
    success?: boolean;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  return audit({
    actorUserId: ctx.user.id,
    ...input,
  });
}

function safeStringify(obj: Record<string, unknown>): string {
  // Strip any field that looks like a key/secret before storing.
  const redacted: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/key|secret|token|password|auth/i.test(k)) {
      redacted[k] = "[redacted]";
    } else {
      redacted[k] = v;
    }
  }
  return JSON.stringify(redacted);
}

function cryptoRandom(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Resolve an admin's role label for display. */
export function roleLabel(role: string): string {
  if (role === "super_admin") return "Super Admin";
  if (role === "admin") return "Admin";
  return "User";
}
