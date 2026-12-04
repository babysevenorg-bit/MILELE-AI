export type ChatView =
  | "landing"
  | "login"
  | "signup"
  | "onboarding"
  | "app";

export type AppSection =
  | "dashboard"
  | "chat"
  | "models"
  | "profile"
  | "settings"
  | "usage";

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  image: string | null;
  emailVerified: string | null;
  profile: {
    displayName: string | null;
    country: string | null;
    language: string | null;
    currency: string | null;
    timezone: string | null;
    locale: string | null;
    onboarded: boolean;
  } | null;
  preferences: {
    theme: string;
    defaultProvider: string | null;
    defaultModel: string | null;
    responsePreference: string;
    conversationStorage: string;
    accountPrivacy: string;
    emailNotifications: boolean;
    productNotifications: boolean;
  } | null;
};

export type ConversationDto = {
  id: string;
  title: string;
  providerId: string | null;
  modelId: string | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
  lastMessagePreview?: string | null;
};

export type MessageDto = {
  id: string;
  conversationId: string;
  role: string;
  content: string;
  provider: string | null;
  model: string | null;
  executionSource: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
};

export type ProviderDto = {
  key: string;
  name: string;
  available: boolean;
  reason?: string;
  executionSource: "cloud";
};

export type ModelDto = {
  key: string;
  name: string;
  description?: string;
  contextWindow?: number;
  modalities: string[];
  capabilities: string[];
  availability: "cloud" | "downloadable" | "both";
  platformSupport: { web: boolean; android: boolean; ios: boolean };
  freeTier: boolean;
  useCases: string[];
  providerKey: string;
  providerName: string;
  providerAvailable: boolean;
};

export type UsageDto = {
  totalRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  byProvider: { provider: string; requests: number; tokens: number }[];
  recent: {
    id: string;
    provider: string;
    model: string | null;
    inputTokens: number;
    outputTokens: number;
    status: string;
    createdAt: string;
  }[];
};

export type NotificationDto = {
  id: string;
  title: string;
  body: string | null;
  type: string;
  read: boolean;
  createdAt: string;
};
