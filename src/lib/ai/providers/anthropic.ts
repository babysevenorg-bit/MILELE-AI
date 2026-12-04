import type {
  AiProvider,
  ChatMeta,
  ChatRequest,
  ChatResult,
  ModelDescriptor,
  ProviderTestOutput,
} from "@/lib/ai/types";
import { resolveApiKey } from "@/lib/ai/credentials";
import { safeError } from "./openai-compat";

/**
 * Anthropic Claude adapter — uses the Messages API (different from OpenAI).
 * https://docs.anthropic.com/en/api/messages
 */
const BASE = "https://api.anthropic.com";

const MODELS: ModelDescriptor[] = [
  {
    key: "claude-3-5-sonnet-20241022",
    name: "Claude 3.5 Sonnet (Anthropic)",
    description: "Anthropic's flagship model for complex reasoning, code and analysis.",
    contextWindow: 200_000,
    modalities: ["text", "vision"],
    capabilities: ["streaming", "code", "reasoning", "markdown", "analysis"],
    availability: "cloud",
    platformSupport: { web: true, android: true, ios: true },
    freeTier: false,
    useCases: ["Complex reasoning", "Long-form writing", "Code", "Analysis"],
  },
  {
    key: "claude-3-5-haiku-20241022",
    name: "Claude 3.5 Haiku (Anthropic)",
    description: "Fast, compact Claude model for everyday tasks.",
    contextWindow: 200_000,
    modalities: ["text"],
    capabilities: ["streaming", "code", "markdown"],
    availability: "cloud",
    platformSupport: { web: true, android: true, ios: true },
    freeTier: false,
    useCases: ["Quick answers", "Drafts", "Mobile"],
  },
];

export class AnthropicProvider implements AiProvider {
  readonly key = "anthropic";
  readonly name = "Anthropic Claude";
  readonly executionSource = "cloud" as const;
  available: boolean;
  unavailableReason?: string;

  constructor() {
    this.available = Boolean(process.env.ANTHROPIC_API_KEY);
    if (!this.available) this.unavailableReason = "ANTHROPIC_API_KEY not configured";
  }

  listModels() {
    return MODELS;
  }

  resolveKey() {
    return resolveApiKey(this.key, "ANTHROPIC_API_KEY");
  }

  private headers(apiKey: string) {
    return {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    };
  }

  /** Anthropic splits system prompt from messages. */
  private split(req: ChatRequest) {
    const system = req.systemPrompt || undefined;
    const messages = req.messages.map((m) => ({ role: m.role, content: m.content }));
    return { system, messages };
  }

  async generate(req: ChatRequest, apiKey: string): Promise<ChatResult> {
    const model = req.model || MODELS[0].key;
    const { system, messages } = this.split(req);
    const res = await fetch(`${BASE}/v1/messages`, {
      method: "POST",
      headers: this.headers(apiKey),
      body: JSON.stringify({
        model,
        system,
        messages,
        max_tokens: req.maxTokens || 1024,
        temperature: req.temperature,
      }),
      signal: req.signal,
    });
    if (!res.ok) throw new Error(`Anthropic error ${res.status}`);
    const json: any = await res.json();
    const content = (json?.content || [])
      .map((c: any) => c?.text || "")
      .join("");
    return {
      content,
      meta: {
        provider: this.key,
        model,
        executionSource: "cloud",
        usage: {
          inputTokens: json?.usage?.input_tokens,
          outputTokens: json?.usage?.output_tokens,
        },
        finishReason: json?.stop_reason,
      },
    };
  }

  async *stream(
    req: ChatRequest,
    apiKey: string
  ): AsyncGenerator<string, ChatMeta, unknown> {
    const model = req.model || MODELS[0].key;
    const { system, messages } = this.split(req);
    const res = await fetch(`${BASE}/v1/messages`, {
      method: "POST",
      headers: { ...this.headers(apiKey), Accept: "text/event-stream" },
      body: JSON.stringify({
        model,
        system,
        messages,
        max_tokens: req.maxTokens || 1024,
        temperature: req.temperature,
        stream: true,
      }),
      signal: req.signal,
    });
    if (!res.ok || !res.body) throw new Error(`Anthropic error ${res.status}`);

    const reader = res.body.getReader();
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
          try {
            const json = JSON.parse(line.slice(5).trim());
            if (json?.type === "content_block_delta" && json.delta?.text) {
              yield json.delta.text;
            }
            if (json?.type === "message_delta" && json.usage) {
              usage = {
                inputTokens: usage?.inputTokens,
                outputTokens: json.usage.output_tokens,
              };
            }
            if (json?.type === "message_stop") finishReason = "stop";
            if (json?.type === "message_start" && json.message?.usage) {
              usage = {
                inputTokens: json.message.usage.input_tokens,
                outputTokens: json.message.usage.output_tokens,
              };
            }
          } catch {
            /* ignore */
          }
        }
      }
      return { provider: this.key, model, executionSource: "cloud", usage, finishReason };
    } finally {
      try {
        reader.releaseLock();
      } catch {
        /* noop */
      }
    }
  }

  async testConnection(opts: {
    model: string;
    apiKey: string;
    signal?: AbortSignal;
  }): Promise<ProviderTestOutput> {
    const start = Date.now();
    try {
      const res = await fetch(`${BASE}/v1/messages`, {
        method: "POST",
        headers: this.headers(opts.apiKey),
        body: JSON.stringify({
          model: opts.model,
          messages: [{ role: "user", content: "ping" }],
          max_tokens: 1,
        }),
        signal: opts.signal,
      });
      const latencyMs = Date.now() - start;
      if (res.ok) return { ok: true, httpStatus: res.status, latencyMs };
      const cat =
        res.status === 401 ? "invalid_credentials" :
        res.status === 429 ? "rate_limited" :
        res.status === 404 ? "model_unavailable" : "unknown";
      return {
        ok: false,
        httpStatus: res.status,
        latencyMs,
        errorCategory: cat,
        errorMessage: safeError(await res.text().catch(() => "")),
      };
    } catch (e: any) {
      const latencyMs = Date.now() - start;
      if (e?.name === "AbortError" || /timeout/i.test(e?.message || "")) {
        return { ok: false, latencyMs, errorCategory: "timeout", errorMessage: "Request timed out" };
      }
      return {
        ok: false,
        latencyMs,
        errorCategory: "network",
        errorMessage: safeError(e?.message || "Network error"),
      };
    }
  }
}
