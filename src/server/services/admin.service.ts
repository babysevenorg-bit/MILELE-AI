import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword, generateSessionToken, hashToken } from "@/lib/crypto";
import { setSessionCookie } from "@/lib/session";
import { AuthError } from "@/lib/session";
import { getClientIp, getUserAgent, detectPlatform } from "@/lib/client-info";
import { encryptSecret, decryptSecret, maskedHint, maskSecret, isEncryptionConfigured } from "@/lib/encryption";
import { generateTotpSecret, verifyTotp, buildOtpauthUri } from "@/lib/totp";
import { getProvider } from "@/lib/ai/provider";
import { audit } from "@/lib/admin-auth";
import { apiRateLimit } from "@/lib/rate-limit";
import type { ProviderTestOutput } from "@/lib/ai/types";

const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

function bootstrapAllowlist(): string[] {
  const list: string[] = [];
  const primary = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  if (primary) list.push(primary);
  const extra = process.env.ADMIN_BOOTSTRAP_ALLOWLIST?.trim().toLowerCase();
  if (extra) list.push(...extra.split(",").map((s) => s.trim()).filter(Boolean));
  return list;
}

/** Create or promote the first administrator. Email allowlist + transaction lock make this one-time. */
export async function bootstrapFirstAdmin(input: { name: string; email: string; password: string }): Promise<{ userId: string }> {
  const allow = bootstrapAllowlist();
  if (allow.length === 0) {
    throw new Error("Admin bootstrap is not configured (ADMIN_BOOTSTRAP_EMAIL not set).");
  }
  const normalized = input.email.trim().toLowerCase();
  if (!allow.includes(normalized)) {
    throw new AuthError("This email is not authorized for admin bootstrap.", 403);
  }
  const passwordHash = hashPassword(input.password);
  const userId = await db.$transaction(async (tx) => {
    // Serialize concurrent attempts so two requests cannot both claim first-admin status.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(736290184112)`;
    const existingAdmin = await tx.user.findFirst({
      where: { role: { in: ["admin", "super_admin"] } },
      select: { id: true },
    });
    if (existingAdmin) {
      throw new AuthError("Administrator setup is already complete. Sign in instead.", 409);
    }

    const existingUser = await tx.user.findUnique({ where: { email: normalized } });
    if (existingUser) {
      if (existingUser.status !== "active") throw new AuthError("This account is not active.", 403);
      if (existingUser.passwordHash && !verifyPassword(input.password, existingUser.passwordHash)) {
        throw new AuthError("That email already has an account. Enter its current password to continue.", 401);
      }
      const updated = await tx.user.update({
        where: { id: existingUser.id },
        data: {
          name: input.name.trim(),
          passwordHash,
          role: "super_admin",
          accounts: existingUser.passwordHash ? undefined : {
            create: { provider: "credentials", providerAccountId: normalized },
          },
        },
      });
      return updated.id;
    }

    const created = await tx.user.create({
      data: {
        email: normalized,
        name: input.name.trim(),
        passwordHash,
        role: "super_admin",
        status: "active",
        accounts: { create: { provider: "credentials", providerAccountId: normalized } },
        profile: { create: { onboarded: false } },
        preferences: { create: {} },
      },
    });
    return created.id;
  }, { isolationLevel: "Serializable" });
  await audit({
    actorUserId: userId,
    action: "admin.bootstrap",
    resourceType: "user",
    resourceId: userId,
    metadata: { email: normalized, role: "super_admin" },
  });
  return { userId };
}

export async function adminBootstrapAvailable(): Promise<boolean> {
  if (bootstrapAllowlist().length === 0) return false;
  return (await db.user.count({ where: { role: { in: ["admin", "super_admin"] } } })) === 0;
}

// ---------------------------------------------------------------------------
// Admin auth (login with optional MFA)
// ---------------------------------------------------------------------------

export async function adminLogin(input: {
  email: string;
  password: string;
  totpCode?: string;
}): Promise<{ user: AdminAuthUser; token: string; mfaRequired: boolean }> {
  const rl = apiRateLimit(`admin:${input.email.toLowerCase()}`, "auth");
  if (!rl.ok) throw new AuthError("Too many attempts. Try again shortly.", 429);

  const email = input.email.toLowerCase().trim();
  const user = await db.user.findUnique({
    where: { email },
    include: { adminMfa: true },
  });
  if (!user || !user.passwordHash) {
    await audit({ action: "admin.login", success: false, metadata: { email, reason: "no_user" } });
    throw new AuthError("Invalid credentials.", 401);
  }
  if (user.role !== "admin" && user.role !== "super_admin") {
    await audit({ actorUserId: user.id, action: "admin.login", success: false, metadata: { reason: "not_admin" } });
    throw new AuthError("This account does not have administrator access.", 403);
  }
  if (user.status !== "active") {
    throw new AuthError("This account is not active.", 403);
  }
  if (!verifyPassword(input.password, user.passwordHash)) {
    await audit({ actorUserId: user.id, action: "admin.login", success: false, metadata: { reason: "bad_password" } });
    throw new AuthError("Invalid credentials.", 401);
  }

  // MFA check
  if (user.adminMfa && user.adminMfa.enabled) {
    if (!input.totpCode) {
      return { user: shapeAdminAuthUser(user), token: "", mfaRequired: true };
    }
    try {
      const secret = decryptSecret({
        encryptedKey: user.adminMfa.encryptedKey,
        iv: user.adminMfa.iv,
        tag: user.adminMfa.tag,
      });
      if (!verifyTotp(secret, input.totpCode)) {
        await audit({ actorUserId: user.id, action: "admin.login", success: false, metadata: { reason: "bad_mfa" } });
        throw new AuthError("Invalid verification code.", 401);
      }
    } catch (e) {
      if (e instanceof AuthError) throw e;
      throw new AuthError("MFA verification failed.", 401);
    }
  }

  const token = await createAdminSession(user.id);
  await audit({ actorUserId: user.id, action: "admin.login", success: true });
  return { user: shapeAdminAuthUser(user), token, mfaRequired: false };
}

async function createAdminSession(userId: string): Promise<string> {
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

export type AdminAuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  mfaEnabled: boolean;
};

function shapeAdminAuthUser(u: {
  id: string;
  email: string;
  name: string | null;
  role: string;
  adminMfa?: { enabled: boolean } | null;
}): AdminAuthUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    mfaEnabled: Boolean(u.adminMfa?.enabled),
  };
}

// ---------------------------------------------------------------------------
// MFA enrollment
// ---------------------------------------------------------------------------

export async function startMfaEnrollment(userId: string): Promise<{
  secret: string;
  otpauthUri: string;
}> {
  if (!isEncryptionConfigured()) {
    throw new AuthError("Encryption is not configured (ADMIN_ENCRYPTION_KEY).", 500);
  }
  const secret = generateTotpSecret();
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new AuthError("User not found.", 404);

  const enc = encryptSecret(secret);
  await db.adminMfa.upsert({
    where: { userId },
    update: { encryptedKey: enc.encryptedKey, iv: enc.iv, tag: enc.tag, enabled: false },
    create: { userId, encryptedKey: enc.encryptedKey, iv: enc.iv, tag: enc.tag, enabled: false },
  });

  return {
    secret,
    otpauthUri: buildOtpauthUri({
      issuer: "MILELE AI Admin",
      account: user.email,
      secret,
    }),
  };
}

export async function verifyAndEnableMfa(userId: string, code: string): Promise<boolean> {
  const rec = await db.adminMfa.findUnique({ where: { userId } });
  if (!rec || rec.enabled) {
    throw new AuthError("No pending MFA enrollment found.", 400);
  }
  const secret = decryptSecret({ encryptedKey: rec.encryptedKey, iv: rec.iv, tag: rec.tag });
  if (!verifyTotp(secret, code)) {
    throw new AuthError("Invalid verification code.", 401);
  }
  await db.adminMfa.update({ where: { userId }, data: { enabled: true, enrolledAt: new Date() } });
  await audit({ actorUserId: userId, action: "admin.mfa.enabled", success: true });
  return true;
}

export async function disableMfa(userId: string): Promise<void> {
  await db.adminMfa.deleteMany({ where: { userId } });
  await audit({ actorUserId: userId, action: "admin.mfa.disabled", success: true });
}

// ---------------------------------------------------------------------------
// Providers
// ---------------------------------------------------------------------------

export type ProviderConfigDto = {
  key: string;
  name: string;
  description: string | null;
  enabled: boolean;
  priority: number;
  isDefault: boolean;
  timeoutMs: number;
  rateLimitRpm: number | null;
  source: string;
  config: Record<string, unknown> | null;
  adapterAvailable: boolean;
  adapterReason: string | null;
  hasCredential: boolean;
  credentialHint: string | null;
  lastTest: ProviderTestResultDto | null;
  createdAt: string;
  updatedAt: string;
};

export type ProviderTestResultDto = {
  id: string;
  status: string;
  httpStatus: number | null;
  latencyMs: number | null;
  errorCategory: string | null;
  errorMessage: string | null;
  createdAt: string;
};

function toProviderConfigDto(p: any): ProviderConfigDto {
  const activeCred = p.credentials?.find((c: any) => c.status === "active");
  return {
    key: p.key,
    name: p.name,
    description: p.description,
    enabled: p.enabled,
    priority: p.priority,
    isDefault: p.isDefault,
    timeoutMs: p.timeoutMs,
    rateLimitRpm: p.rateLimitRpm,
    source: p.source,
    config: p.config ? safeParse(p.config) : null,
    adapterAvailable: p._adapterAvailable ?? false,
    adapterReason: p._adapterReason ?? null,
    hasCredential: Boolean(activeCred),
    credentialHint: activeCred ? maskedHint(activeCred.encryptedKey, activeCred.iv, activeCred.tag) : null,
    lastTest: p.testResults?.[0] ? toTestResultDto(p.testResults[0]) : null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

function toTestResultDto(t: any): ProviderTestResultDto {
  return {
    id: t.id,
    status: t.status,
    httpStatus: t.httpStatus,
    latencyMs: t.latencyMs,
    errorCategory: t.errorCategory,
    errorMessage: t.errorMessage,
    createdAt: t.createdAt.toISOString(),
  };
}

function safeParse(s: string | null): Record<string, unknown> | null {
  if (!s) return null;
  try { return JSON.parse(s); } catch { return null; }
}

export async function listProvidersAdmin() {
  // Merge DB configs with adapter registry. DB is source of truth for admin settings;
  // adapters provide the catalog + capability info.
  const { PROVIDERS } = await import("@/lib/ai/provider");
  const dbConfigs = await db.providerConfig.findMany({
    include: { credentials: true, testResults: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const dbMap = new Map(dbConfigs.map((c) => [c.key, c]));

  const merged = PROVIDERS.map((adapter) => {
    const dbCfg = dbMap.get(adapter.key);
    return {
      key: adapter.key,
      name: adapter.name,
      description: dbCfg?.description || null,
      enabled: dbCfg?.enabled ?? false,
      priority: dbCfg?.priority ?? 100,
      isDefault: dbCfg?.isDefault ?? false,
      timeoutMs: dbCfg?.timeoutMs ?? 30000,
      rateLimitRpm: dbCfg?.rateLimitRpm ?? null,
      source: dbCfg?.source || "environment",
      config: dbCfg?.config || null,
      _adapterAvailable: adapter.available,
      _adapterReason: adapter.unavailableReason || null,
      credentials: dbCfg?.credentials || [],
      testResults: dbCfg?.testResults || [],
      createdAt: dbCfg?.createdAt || new Date(),
      updatedAt: dbCfg?.updatedAt || new Date(),
    };
  });
  return merged.map(toProviderConfigDto);
}

export async function upsertProviderConfig(
  ctxUserId: string,
  key: string,
  patch: {
    name?: string;
    description?: string;
    enabled?: boolean;
    priority?: number;
    isDefault?: boolean;
    timeoutMs?: number;
    rateLimitRpm?: number | null;
    config?: Record<string, unknown>;
  }
) {
  const adapter = getProvider(key);
  const name = patch.name || adapter?.name || key;
  const updated = await db.providerConfig.upsert({
    where: { key },
    update: {
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
      ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
      ...(patch.isDefault !== undefined ? { isDefault: patch.isDefault } : {}),
      ...(patch.timeoutMs !== undefined ? { timeoutMs: patch.timeoutMs } : {}),
      ...(patch.rateLimitRpm !== undefined ? { rateLimitRpm: patch.rateLimitRpm } : {}),
      ...(patch.config !== undefined ? { config: JSON.stringify(patch.config) } : {}),
    },
    create: {
      key,
      name,
      description: patch.description,
      enabled: patch.enabled ?? false,
      priority: patch.priority ?? 100,
      isDefault: patch.isDefault ?? false,
      timeoutMs: patch.timeoutMs ?? 30000,
      rateLimitRpm: patch.rateLimitRpm ?? null,
      config: patch.config ? JSON.stringify(patch.config) : null,
      source: "database",
    },
  });

  // If setting as default, unset others.
  if (patch.isDefault) {
    await db.providerConfig.updateMany({
      where: { key: { not: key }, isDefault: true },
      data: { isDefault: false },
    });
  }

  await audit({
    actorUserId: ctxUserId,
    action: "provider.update",
    resourceType: "provider",
    resourceId: key,
    metadata: { enabled: patch.enabled, priority: patch.priority, isDefault: patch.isDefault },
  });
  return { key: updated.key, enabled: updated.enabled };
}

// ---------------------------------------------------------------------------
// Credentials (encrypted)
// ---------------------------------------------------------------------------

export async function saveProviderCredential(
  ctxUserId: string,
  providerKey: string,
  apiKey: string
): Promise<{ saved: boolean; hint: string }> {
  if (!isEncryptionConfigured()) {
    throw new AuthError("Encryption is not configured (ADMIN_ENCRYPTION_KEY).", 500);
  }
  if (!apiKey || apiKey.length < 8) {
    throw new AuthError("API key looks invalid.", 400);
  }
  // Ensure a ProviderConfig row exists.
  await db.providerConfig.upsert({
    where: { key: providerKey },
    update: {},
    create: { key: providerKey, name: providerKey, source: "database" },
  });
  // Rotate previous active → rotated.
  await db.providerCredential.updateMany({
    where: { providerKey, status: "active" },
    data: { status: "rotated" },
  });
  const enc = encryptSecret(apiKey);
  const cred = await db.providerCredential.create({
    data: {
      providerKey,
      label: "default",
      encryptedKey: enc.encryptedKey,
      iv: enc.iv,
      tag: enc.tag,
      status: "active",
    },
  });
  await audit({
    actorUserId: ctxUserId,
    action: "credential.saved",
    resourceType: "provider",
    resourceId: providerKey,
    metadata: { credentialId: cred.id },
  });
  return { saved: true, hint: maskSecret(apiKey) };
}

export async function revokeProviderCredential(
  ctxUserId: string,
  credentialId: string
): Promise<void> {
  const cred = await db.providerCredential.findUnique({ where: { id: credentialId } });
  if (!cred) throw new AuthError("Credential not found.", 404);
  await db.providerCredential.update({
    where: { id: credentialId },
    data: { status: "revoked" },
  });
  await audit({
    actorUserId: ctxUserId,
    action: "credential.revoked",
    resourceType: "provider",
    resourceId: cred.providerKey,
    metadata: { credentialId },
  });
}

// ---------------------------------------------------------------------------
// Connection testing — makes REAL authenticated requests
// ---------------------------------------------------------------------------

export async function testProviderConnection(
  ctxUserId: string,
  providerKey: string,
  opts: { model: string; apiKeyOverride?: string }
): Promise<ProviderTestOutput & { resultId: string }> {
  const adapter = getProvider(providerKey);
  if (!adapter) throw new AuthError("Unknown provider.", 404);

  // Use override if provided (testing a new key before saving), else resolve.
  let apiKey = opts.apiKeyOverride;
  if (!apiKey) {
    apiKey = (await adapter.resolveKey()) || undefined;
  }
  if (!apiKey && providerKey !== "milele-cloud") {
    throw new AuthError("No credential available to test. Save a key first.", 400);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  let result: ProviderTestOutput;
  try {
    result = await adapter.testConnection({
      model: opts.model,
      apiKey: apiKey || "",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  // Ensure a ProviderConfig row exists (test may run before admin configures it).
  const adapterName = adapter.name;
  await db.providerConfig.upsert({
    where: { key: providerKey },
    update: {},
    create: { key: providerKey, name: adapterName, source: "database" },
  });

  // Persist the result.
  const rec = await db.providerTestResult.create({
    data: {
      providerKey,
      modelKey: opts.model,
      status: result.ok ? "pass" : "fail",
      httpStatus: result.httpStatus ?? null,
      latencyMs: result.latencyMs,
      errorCategory: result.errorCategory || null,
      errorMessage: result.errorMessage || null,
    },
  });

  // Update model test status if a configured model matches.
  await db.cloudModelConfig.updateMany({
    where: { providerKey, modelKey: opts.model },
    data: { testedAt: new Date(), testStatus: result.ok ? "pass" : "fail" },
  });

  await audit({
    actorUserId: ctxUserId,
    action: "provider.test",
    resourceType: "provider",
    resourceId: providerKey,
    success: result.ok,
    metadata: { model: opts.model, httpStatus: result.httpStatus, latencyMs: result.latencyMs },
  });

  return { ...result, resultId: rec.id };
}

// ---------------------------------------------------------------------------
// Cloud models
// ---------------------------------------------------------------------------

export type CloudModelDto = {
  id: string;
  providerKey: string;
  modelKey: string;
  displayName: string;
  description: string | null;
  enabled: boolean;
  isDefault: boolean;
  capabilities: string[];
  contextWindow: number | null;
  sortPriority: number;
  pricing: Record<string, unknown> | null;
  testedAt: string | null;
  testStatus: string;
  availability: string;
  inCatalog: boolean;
};

export async function listCloudModelsAdmin() {
  const { listAllModels } = await import("@/lib/ai/provider");
  const catalog = listAllModels(); // adapter catalog
  const dbModels = await db.cloudModelConfig.findMany();
  const dbMap = new Map(dbModels.map((m) => [m.modelKey, m]));

  const all = catalog.map(({ provider, model }) => {
    const dbm = dbMap.get(model.key);
    return {
      id: dbm?.id || `catalog:${model.key}`,
      providerKey: provider.key,
      modelKey: model.key,
      displayName: dbm?.displayName || model.name,
      description: dbm?.description || model.description || null,
      enabled: dbm?.enabled ?? false,
      isDefault: dbm?.isDefault ?? false,
      capabilities: dbm?.capabilities ? safeParseArray(dbm.capabilities) : model.capabilities,
      contextWindow: dbm?.contextWindow ?? model.contextWindow ?? null,
      sortPriority: dbm?.sortPriority ?? 100,
      pricing: dbm?.pricing ? safeParse(dbm.pricing) : null,
      testedAt: dbm?.testedAt?.toISOString() ?? null,
      testStatus: dbm?.testStatus ?? "untested",
      availability: dbm?.availability ?? model.availability,
      inCatalog: true,
    };
  });
  return all as CloudModelDto[];
}

function safeParseArray(s: string | null): string[] {
  if (!s) return [];
  try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch { return []; }
}

export async function upsertCloudModel(
  ctxUserId: string,
  providerKey: string,
  modelKey: string,
  patch: {
    displayName?: string;
    description?: string;
    enabled?: boolean;
    isDefault?: boolean;
    capabilities?: string[];
    contextWindow?: number;
    sortPriority?: number;
    pricing?: Record<string, unknown>;
    availability?: string;
  }
) {
  const existing = await db.cloudModelConfig.findUnique({ where: { modelKey } });

  // Ensure a ProviderConfig row exists (FK requirement).
  const adapterName = getProvider(providerKey)?.name || providerKey;
  await db.providerConfig.upsert({
    where: { key: providerKey },
    update: {},
    create: { key: providerKey, name: adapterName, source: "database" },
  });

  const data: Record<string, unknown> = {
    providerKey,
    ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
    ...(patch.description !== undefined ? { description: patch.description } : {}),
    ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
    ...(patch.isDefault !== undefined ? { isDefault: patch.isDefault } : {}),
    ...(patch.capabilities !== undefined ? { capabilities: JSON.stringify(patch.capabilities) } : {}),
    ...(patch.contextWindow !== undefined ? { contextWindow: patch.contextWindow } : {}),
    ...(patch.sortPriority !== undefined ? { sortPriority: patch.sortPriority } : {}),
    ...(patch.pricing !== undefined ? { pricing: JSON.stringify(patch.pricing) } : {}),
    ...(patch.availability !== undefined ? { availability: patch.availability } : {}),
  };

  if (existing) {
    await db.cloudModelConfig.update({ where: { modelKey }, data });
  } else {
    await db.cloudModelConfig.create({
      data: {
        modelKey,
        providerKey,
        displayName: patch.displayName || modelKey,
        ...data,
      } as any,
    });
  }

  if (patch.isDefault) {
    await db.cloudModelConfig.updateMany({
      where: { modelKey: { not: modelKey }, isDefault: true },
      data: { isDefault: false },
    });
  }

  await audit({
    actorUserId: ctxUserId,
    action: "model.update",
    resourceType: "model",
    resourceId: modelKey,
    metadata: { provider: providerKey, enabled: patch.enabled, isDefault: patch.isDefault },
  });
  return { modelKey, enabled: patch.enabled };
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function listUsersAdmin(q?: string) {
  const where = q
    ? {
        OR: [
          { email: { contains: q, mode: "insensitive" as const } },
          { name: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};
  const users = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      emailVerified: true,
      createdAt: true,
      _count: { select: { conversations: true, usageRecords: true, sessions: true } },
    },
  });
  return users.map((u) => ({
    ...u,
    emailVerified: u.emailVerified?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  }));
}

export async function setUserStatus(
  ctxUserId: string,
  userId: string,
  status: "active" | "suspended"
) {
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) throw new AuthError("User not found.", 404);
  if (target.role === "super_admin") {
    throw new AuthError("Cannot suspend a super admin.", 403);
  }
  await db.user.update({ where: { id: userId }, data: { status } });
  if (status === "suspended") {
    await db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  await audit({
    actorUserId: ctxUserId,
    action: status === "suspended" ? "user.suspended" : "user.reactivated",
    resourceType: "user",
    resourceId: userId,
    metadata: { email: target.email },
  });
  return { userId, status };
}

// ---------------------------------------------------------------------------
// Dashboard stats (real data)
// ---------------------------------------------------------------------------

export async function getDashboardStats() {
  const [totalUsers, activeUsers, suspendedUsers, admins, totalRequests, failedRequests, totalInput, totalOutput, recentAudit] =
    await Promise.all([
      db.user.count({ where: { status: "active" } }),
      db.user.count({ where: { status: "active" } }),
      db.user.count({ where: { status: "suspended" } }),
      db.user.count({ where: { role: { in: ["admin", "super_admin"] } } }),
      db.usageRecord.count(),
      db.usageRecord.count({ where: { status: "error" } }),
      db.usageRecord.aggregate({ _sum: { inputTokens: true } }),
      db.usageRecord.aggregate({ _sum: { outputTokens: true } }),
      db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { user: true } }),
    ]);

  const byProviderRows = await db.usageRecord.groupBy({
    by: ["provider"],
    _count: { _all: true },
    _sum: { inputTokens: true, outputTokens: true },
  });
  const providerDistribution = byProviderRows.map((r) => ({
    provider: r.provider,
    requests: r._count._all,
    tokens: (r._sum.inputTokens || 0) + (r._sum.outputTokens || 0),
  }));

  const totalConversations = await db.conversation.count();

  // Provider connection status (from last tests)
  const providerTests = await db.providerTestResult.findMany({
    distinct: ["providerKey"],
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const providerStatus = providerTests.map((t) => ({
    provider: t.providerKey,
    status: t.status,
    testedAt: t.createdAt.toISOString(),
  }));

  return {
    users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers, admins },
    ai: {
      totalRequests,
      failedRequests,
      totalInputTokens: totalInput._sum.inputTokens || 0,
      totalOutputTokens: totalOutput._sum.outputTokens || 0,
      totalConversations,
    },
    providerDistribution,
    providerStatus,
    recentAudit: recentAudit.map((a) => ({
      id: a.id,
      action: a.action,
      success: a.success,
      actor: a.user?.email || null,
      createdAt: a.createdAt.toISOString(),
    })),
    generatedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Audit logs
// ---------------------------------------------------------------------------

export async function listAuditLogs(opts: { action?: string; limit?: number } = {}) {
  const logs = await db.auditLog.findMany({
    where: opts.action ? { action: { contains: opts.action } } : {},
    orderBy: { createdAt: "desc" },
    take: Math.min(opts.limit || 100, 500),
    include: { user: true },
  });
  return logs.map((a) => ({
    id: a.id,
    action: a.action,
    resourceType: a.resourceType,
    resourceId: a.resourceId,
    success: a.success,
    actor: a.user ? { id: a.user.id, email: a.user.email, name: a.user.name } : null,
    metadata: safeParse(a.metadata),
    ip: a.ip,
    correlationId: a.correlationId,
    createdAt: a.createdAt.toISOString(),
  }));
}

// ---------------------------------------------------------------------------
// System health
// ---------------------------------------------------------------------------

export async function getSystemHealth() {
  const encryption = isEncryptionConfigured();
  const { PROVIDERS } = await import("@/lib/ai/provider");
  let dbOk = false;
  let dbLatency = 0;
  try {
    const start = Date.now();
    await db.user.findFirst({ select: { id: true } });
    dbLatency = Date.now() - start;
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const providers = PROVIDERS.map((p) => ({
    key: p.key,
    name: p.name,
    available: p.available,
    reason: p.unavailableReason || null,
  }));

  const envStatus = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    ADMIN_ENCRYPTION_KEY: encryption,
    AUTH_SECRET: Boolean(process.env.AUTH_SECRET),
    NVIDIA_API_KEY: Boolean(process.env.NVIDIA_API_KEY),
    OPENROUTER_API_KEY: Boolean(process.env.OPENROUTER_API_KEY),
    ANTHROPIC_API_KEY: Boolean(process.env.ANTHROPIC_API_KEY),
    OPENAI_API_KEY: Boolean(process.env.OPENAI_API_KEY),
    GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY),
  };

  return {
    database: { ok: dbOk, latencyMs: dbLatency },
    encryption: { configured: encryption },
    providers,
    env: envStatus,
    nodeEnv: process.env.NODE_ENV || "development",
  };
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function getSettings() {
  const rows = await db.systemSetting.findMany();
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

export async function setSetting(ctxUserId: string, key: string, value: string) {
  await db.systemSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  await audit({
    actorUserId: ctxUserId,
    action: "settings.changed",
    resourceType: "setting",
    resourceId: key,
  });
  return { key, value };
}
