import { z } from "zod";

export const emailSchema = z
  .string()
  .min(1, "Email is required")
  .email("Enter a valid email")
  .max(254);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const signupSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const onboardingSchema = z.object({
  country: z.string().min(2).max(2).optional(),
  language: z.string().min(2).max(10).optional(),
  currency: z.string().optional(),
  timezone: z.string().optional(),
  locale: z.string().optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  displayName: z.string().max(80).optional(),
  bio: z.string().max(500).optional(),
  image: z.string().url().optional().or(z.literal("")),
});

export const updatePreferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  defaultProvider: z.string().optional(),
  defaultModel: z.string().optional(),
  responsePreference: z.enum(["concise", "balanced", "detailed"]).optional(),
  accessibility: z.record(z.string(), z.unknown()).optional(),
  conversationStorage: z.enum(["enabled", "disabled"]).optional(),
  accountPrivacy: z.enum(["private", "public"]).optional(),
  emailNotifications: z.boolean().optional(),
  productNotifications: z.boolean().optional(),
});

export const sendMessageSchema = z.object({
  conversationId: z.string().min(1).optional(),
  content: z.string().min(1, "Message cannot be empty").max(16_000),
  provider: z.string().optional(),
  model: z.string().optional(),
  regenerateMessageId: z.string().optional(),
});

export const createConversationSchema = z.object({
  title: z.string().max(200).optional(),
  provider: z.string().optional(),
  model: z.string().optional(),
});

export const updateConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  pinned: z.boolean().optional(),
});

export const renameMessageEditSchema = z.object({
  content: z.string().min(1).max(16_000),
});
