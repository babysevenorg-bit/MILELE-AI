import { z } from "zod";

export const bootstrapSchema = z.object({
  name: z.string().min(1).max(80),
  email: z.string().email().max(254),
  password: z.string().min(8).max(128).regex(/[A-Za-z]/).regex(/[0-9]/),
});

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().optional(),
});

export const providerUpdateSchema = z.object({
  name: z.string().max(80).optional(),
  description: z.string().max(500).optional(),
  enabled: z.boolean().optional(),
  priority: z.number().int().min(0).max(1000).optional(),
  isDefault: z.boolean().optional(),
  timeoutMs: z.number().int().min(1000).max(120000).optional(),
  rateLimitRpm: z.number().int().min(1).max(100000).nullable().optional(),
  config: z.record(z.string(), z.unknown()).optional(),
});

export const saveCredentialSchema = z.object({
  apiKey: z.string().min(8, "API key is too short").max(500),
});

export const testConnectionSchema = z.object({
  model: z.string().min(1),
  apiKeyOverride: z.string().optional(),
});

export const modelUpdateSchema = z.object({
  providerKey: z.string().min(1),
  displayName: z.string().max(120).optional(),
  description: z.string().max(500).optional(),
  enabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  capabilities: z.array(z.string()).optional(),
  contextWindow: z.number().int().optional(),
  sortPriority: z.number().int().optional(),
  pricing: z.record(z.string(), z.unknown()).optional(),
  availability: z.string().optional(),
});

export const userStatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
});

export const mfaVerifySchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const setSettingSchema = z.object({
  key: z.string().min(1).max(80),
  value: z.string().max(2000),
});
