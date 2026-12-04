import type {
  AiProvider,
  ChatMeta,
  ChatRequest,
  ChatResult,
  ModelDescriptor,
} from "@/lib/ai/types";
import { ProviderError } from "@/lib/ai/types";

/**
 * NVIDIA-hosted AI provider adapter.
 *
 * Activates only when NVIDIA_API_KEY is configured. Talks to the NVIDIA
 * OpenAI-compatible endpoint (integrate.nvidia.ai). Models are illustrative;
 * update keys/endpoints from the NVIDIA build catalogue when wiring live keys.
 */

const NVIDIA_BASE = "https://integrate.api.nvidia.com/v1";

const MODELS: ModelDescriptor[] = [
  {
    key: "nvidia/llama-3.1-nemotron-70b-instruct",
    name: "Nemotron 70B (NVIDIA)",
    description:
      "NVIDIA-tuned Llama 3.1 70B for helpful, high-quality instruction following.",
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
];

export class NvidiaProvider implements AiProvider {
  readonly key = "nvidia";
  readonly name = "NVIDIA AI";
  readonly executionSource = "cloud" as const;
  available: boolean;
  unavailableReason?: string;

  constructor() {
    this.available = Boolean(process.env.NVIDIA_API_KEY);
    if (!this.available) this.unavailableReason = "NVIDIA_API_KEY not configured";
  }

  listModels() {
    return MODELS;
  }

  private headers() {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`,
      Accept: "text/event-stream",
    };
  }

  async generate(req: ChatRequest): Promise<ChatResult> {
    const modelKey = req.model || MODELS[0].key;
    const res = await fetch(`${NVIDIA_BASE}/chat/completions`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        model: modelKey,
        messages: req.systemPrompt
          ? [{ role: "system", content: req.systemPrompt }, ...req.messages]
          : req.messages,
        temperature: req.temperature,
        max_tokens: req.maxTokens,
        stream: false,
      }),
      signal: req.signal,
    });
    if (!res.ok) throw await toProviderError(res);
    const json: any = await res.json();
    return {
      content: json?.choices?.[0]?.message?.content ?? "",
      meta: {
        provider: this.key,
        model: modelKey,
        executionSource: "cloud",
        usage: {
          inputTokens: json?.usage?.prompt_tokens,
          outputTokens: json?.usage?.completion_tokens,
        },
        finishReason: json?.choices?.[0]?.finish_reason,
      },
    };
  }

  async *stream(req: ChatRequest): AsyncGenerator<string, ChatMeta, unknown> {
    const modelKey = req.model || MODELS[0].key;
    const res = await fetch(`${NVIDIA_BASE}/chat/completions`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        model: modelKey,
        messages: req.systemPrompt
          ? [{ role: "system", content: req.systemPrompt }, ...req.messages]
          : req.messages,
        temperature: req.temperature,
        max_tokens: req.maxTokens,
        stream: true,
      }),
      signal: req.signal,
    });
    if (!res.ok || !res.body) throw await toProviderError(res);
    return yield* consumeOpenAiSse(res.body, this.key, modelKey);
  }
}

export class OpenRouterProvider implements AiProvider {
  readonly key = "openrouter";
  readonly name = "OpenRouter";
  readonly executionSource = "cloud" as const;
  available: boolean;
  unavailableReason?: string;

  constructor() {
    this.available = Boolean(process.env.OPENROUTER_API_KEY);
    if (!this.available) this.unavailableReason = "OPENROUTER_API_KEY not configured";
  }

  listModels(): ModelDescriptor[] {
    return [
      {
        key: "openrouter/auto",
        name: "OpenRouter Auto",
        description:
          "OpenRouter routes your request to the best available model automatically.",
        contextWindow: 128_000,
        modalities: ["text"],
        capabilities: ["streaming", "code", "reasoning", "markdown"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: true,
        useCases: ["General chat", "Routing", "Multi-model"],
      },
      {
        key: "openai/gpt-4o-mini",
        name: "GPT-4o mini (via OpenRouter)",
        description: "Compact, fast multimodal model routed through OpenRouter.",
        contextWindow: 128_000,
        modalities: ["text", "vision"],
        capabilities: ["streaming", "code", "reasoning", "markdown"],
        availability: "cloud",
        platformSupport: { web: true, android: true, ios: true },
        freeTier: false,
        useCases: ["General chat", "Vision", "Code"],
      },
    ];
  }

  private headers() {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "HTTP-Referer": process.env.APPLICATION_URL || "https://milele.ai",
      "X-Title": "MILELE AI",
    };
  }

  async generate(req: ChatRequest): Promise<ChatResult> {
    const modelKey = req.model || "openrouter/auto";
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        model: modelKey,
        messages: req.systemPrompt
          ? [{ role: "system", content: req.systemPrompt }, ...req.messages]
          : req.messages,
        temperature: req.temperature,
        max_tokens: req.maxTokens,
        stream: false,
      }),
      signal: req.signal,
    });
    if (!res.ok) throw await toProviderError(res);
    const json: any = await res.json();
    return {
      content: json?.choices?.[0]?.message?.content ?? "",
      meta: {
        provider: this.key,
        model: modelKey,
        executionSource: "cloud",
        usage: {
          inputTokens: json?.usage?.prompt_tokens,
          outputTokens: json?.usage?.completion_tokens,
        },
        finishReason: json?.choices?.[0]?.finish_reason,
      },
    };
  }

  async *stream(req: ChatRequest): AsyncGenerator<string, ChatMeta, unknown> {
    const modelKey = req.model || "openrouter/auto";
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        model: modelKey,
        messages: req.systemPrompt
          ? [{ role: "system", content: req.systemPrompt }, ...req.messages]
          : req.messages,
        temperature: req.temperature,
        max_tokens: req.maxTokens,
        stream: true,
      }),
      signal: req.signal,
    });
    if (!res.ok || !res.body) throw await toProviderError(res);
    return yield* consumeOpenAiSse(res.body, this.key, modelKey);
  }
}

/** Shared SSE consumer for OpenAI-compatible providers (NVIDIA, OpenRouter). */
async function* consumeOpenAiSse(
  body: ReadableStream<Uint8Array>,
  provider: string,
  model: string
): AsyncGenerator<string, ChatMeta, unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let usage: ChatMeta["usage"] | undefined;
  let finishReason: string | undefined;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const json = JSON.parse(payload);
          const delta = json?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) yield delta;
          if (json?.choices?.[0]?.finish_reason)
            finishReason = json.choices[0].finish_reason;
          if (json?.usage) {
            usage = {
              inputTokens: json.usage.prompt_tokens,
              outputTokens: json.usage.completion_tokens,
            };
          }
        } catch {
          /* ignore */
        }
      }
    }
    return {
      provider,
      model,
      executionSource: "cloud",
      usage,
      finishReason,
    };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* noop */
    }
  }
}

async function toProviderError(res: Response): Promise<ProviderError> {
  const text = await res.text().catch(() => "");
  if (res.status === 401)
    return new ProviderError(text || "Invalid provider credentials", "invalid_credentials", 401);
  if (res.status === 429)
    return new ProviderError(text || "Provider rate limit reached", "rate_limited", 429);
  if (res.status === 404)
    return new ProviderError(text || "Model unavailable", "model_unavailable", 404);
  return new ProviderError(text || "Provider error", "provider_outage", res.status);
}
