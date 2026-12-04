export type ChatRole = "system" | "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type ModelDescriptor = {
  key: string; // provider-scoped unique key
  name: string;
  description?: string;
  contextWindow?: number;
  modalities: string[]; // ["text","vision","audio"]
  capabilities: string[]; // ["streaming","code","reasoning","tools"]
  availability: "cloud" | "downloadable" | "both";
  platformSupport: { web: boolean; android: boolean; ios: boolean };
  freeTier: boolean;
  useCases: string[];
};

export type ProviderDescriptor = {
  key: string;
  name: string;
  description?: string;
  available: boolean;
  reason?: string; // why unavailable (e.g. "missing API key")
  executionSource: "cloud";
};

export type ChatRequest = {
  messages: ChatMessage[];
  model?: string; // provider-scoped model key
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  /** caller-provided system prompt prepended */
  systemPrompt?: string;
};

export type ChatUsage = {
  inputTokens?: number;
  outputTokens?: number;
};

export type ChatMeta = {
  provider: string;
  model: string;
  executionSource: "cloud" | "on-device";
  usage?: ChatUsage;
  finishReason?: string;
};

/** A complete (non-streaming) chat result. */
export type ChatResult = {
  content: string;
  meta: ChatMeta;
};

/** Unified provider interface. Adding a provider never requires UI changes. */
export interface AiProvider {
  readonly key: string;
  readonly name: string;
  readonly executionSource: "cloud";
  available: boolean;
  unavailableReason?: string;
  listModels(): ModelDescriptor[];
  /** Resolve the API key (DB credential → env fallback). */
  resolveKey(): Promise<string | null>;
  generate(req: ChatRequest, apiKey: string): Promise<ChatResult>;
  /** Stream deltas. Yields text chunks; finally returns ChatMeta. */
  stream(req: ChatRequest, apiKey: string): AsyncGenerator<string, ChatMeta, unknown>;
  /** Minimal authenticated test request. Never uses mock results. */
  testConnection(opts: {
    model: string;
    apiKey: string;
    signal?: AbortSignal;
  }): Promise<ProviderTestOutput>;
}

export type ProviderTestOutput = {
  ok: boolean;
  httpStatus?: number;
  latencyMs: number;
  errorCategory?:
    | "invalid_credentials"
    | "rate_limited"
    | "timeout"
    | "network"
    | "model_unavailable"
    | "unknown";
  errorMessage?: string; // safe, redacted
};

export class ProviderError extends Error {
  kind:
    | "invalid_credentials"
    | "rate_limited"
    | "model_unavailable"
    | "timeout"
    | "network"
    | "provider_outage"
    | "unknown";
  status: number;
  constructor(
    message: string,
    kind: ProviderError["kind"],
    status = 502
  ) {
    super(message);
    this.name = "ProviderError";
    this.kind = kind;
    this.status = status;
  }
}
