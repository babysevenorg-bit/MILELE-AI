import type { AiProvider, ModelDescriptor, ProviderDescriptor } from "@/lib/ai/types";
import { MileleCloudProvider } from "./providers/milele-cloud";
import { AnthropicProvider } from "./providers/anthropic";
import { OpenAiCompatProvider } from "./providers/openai-compat";

/**
 * Provider registry. Adding a provider = register one instance here.
 * The chat UI + admin console discover providers + models from this.
 */
const PROVIDERS: AiProvider[] = [
  new MileleCloudProvider(),

  new OpenAiCompatProvider({
    key: "nvidia",
    name: "NVIDIA AI",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    envVar: "NVIDIA_API_KEY",
    models: [
      {
        key: "nvidia/llama-3.1-nemotron-70b-instruct",
        name: "Nemotron 70B (NVIDIA)",
        description: "NVIDIA-tuned Llama 3.1 70B for high-quality instruction following.",
        contextWindow: 128_000,
        modalities: ["text"],
        capabilities: ["streaming", "code", "reasoning", "markdown"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: true,
        useCases: ["General chat", "Reasoning", "Instruction following"],
      },
      {
        key: "nvidia/mistral-nemo-minitron-8b-instruct",
        name: "Mistral NeMo Minitron 8B (NVIDIA)",
        description: "Compact, fast NVIDIA-optimized model for low-latency tasks.",
        contextWindow: 128_000,
        modalities: ["text"],
        capabilities: ["streaming", "code", "markdown"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: true,
        useCases: ["Quick answers", "Drafts", "Mobile"],
      },
    ],
  }),

  new OpenAiCompatProvider({
    key: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    envVar: "OPENROUTER_API_KEY",
    extraHeaders: () => ({
      "HTTP-Referer": process.env.APPLICATION_URL || "https://milele.ai",
      "X-Title": "MILELE AI",
    }),
    models: [
      {
        key: "openrouter/auto",
        name: "OpenRouter Auto",
        description: "OpenRouter routes to the best available model automatically.",
        contextWindow: 128_000,
        modalities: ["text"],
        capabilities: ["streaming", "code", "reasoning", "markdown"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: true,
        useCases: ["General chat", "Routing", "Multi-model"],
      },
    ],
  }),

  new OpenAiCompatProvider({
    key: "openai",
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    envVar: "OPENAI_API_KEY",
    models: [
      {
        key: "gpt-4o-mini",
        name: "GPT-4o mini (OpenAI)",
        description: "Compact, fast multimodal OpenAI model.",
        contextWindow: 128_000,
        modalities: ["text", "vision"],
        capabilities: ["streaming", "code", "reasoning", "markdown"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: false,
        useCases: ["General chat", "Vision", "Code"],
      },
      {
        key: "gpt-4o",
        name: "GPT-4o (OpenAI)",
        description: "OpenAI flagship multimodal model.",
        contextWindow: 128_000,
        modalities: ["text", "vision"],
        capabilities: ["streaming", "code", "reasoning", "markdown", "analysis"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: false,
        useCases: ["Complex reasoning", "Vision", "Long-form"],
      },
    ],
  }),

  new OpenAiCompatProvider({
    key: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    envVar: "GEMINI_API_KEY",
    models: [
      {
        key: "gemini-1.5-flash",
        name: "Gemini 1.5 Flash (Google)",
        description: "Fast, efficient Google multimodal model via OpenAI-compat endpoint.",
        contextWindow: 1_000_000,
        modalities: ["text", "vision"],
        capabilities: ["streaming", "code", "reasoning", "markdown"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: true,
        useCases: ["General chat", "Long context", "Vision"],
      },
      {
        key: "gemini-1.5-pro",
        name: "Gemini 1.5 Pro (Google)",
        description: "Google's advanced reasoning model with a 1M token context window.",
        contextWindow: 1_000_000,
        modalities: ["text", "vision"],
        capabilities: ["streaming", "code", "reasoning", "markdown", "analysis"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: false,
        useCases: ["Complex reasoning", "Long context", "Research"],
      },
    ],
  }),

  new AnthropicProvider(),

  // Future providers: add here.
];

export function getProvider(key: string): AiProvider | undefined {
  return PROVIDERS.find((p) => p.key === key);
}

/** The default provider used when a user has no preference. */
export function getDefaultProvider(): AiProvider {
  return PROVIDERS[0];
}

export function listProviders(): ProviderDescriptor[] {
  return PROVIDERS.map((p) => ({
    key: p.key,
    name: p.name,
    available: p.available,
    reason: p.unavailableReason,
    executionSource: p.executionSource,
  }));
}

export function listAvailableProviders(): AiProvider[] {
  return PROVIDERS.filter((p) => p.available);
}

export function listAllModels(): {
  provider: ProviderDescriptor;
  model: ModelDescriptor;
}[] {
  return PROVIDERS.flatMap((p) =>
    p.listModels().map((m) => ({
      provider: {
        key: p.key,
        name: p.name,
        available: p.available,
        reason: p.unavailableReason,
        executionSource: p.executionSource,
      },
      model: m,
    }))
  );
}

export function findModel(providerKey: string, modelKey: string) {
  const p = getProvider(providerKey);
  if (!p) return undefined;
  const model = p.listModels().find((m) => m.key === modelKey);
  if (!model) return undefined;
  return { provider: p, model };
}

export { PROVIDERS };
