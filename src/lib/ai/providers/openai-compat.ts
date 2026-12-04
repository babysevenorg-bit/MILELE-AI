import type {
  AiProvider,
  ChatMeta,
  ChatRequest,
  ChatResult,
  ModelDescriptor,
  ProviderTestOutput,
} from "@/lib/ai/types";
import { ProviderError } from "@/lib/ai/types";
import { resolveApiKey } from "@/lib/ai/credentials";

/**
 * Generic OpenAI-compatible chat completions adapter.
 * Covers NVIDIA, OpenRouter, OpenAI, and Google Gemini (OpenAI-compat endpoint).
 * Each instance is parameterized by key, name, baseUrl, envVar and a model list.
 */

export type OpenAiCompatConfig = {
  key: string;
  name: string;
  baseUrl: string;
  envVar?: string;
  extraHeaders?: (apiKey: string) => Record<string, string>;
  models: ModelDescriptor[];
};

export class OpenAiCompatProvider implements AiProvider {
  readonly key: string;
  readonly name: string;
  readonly executionSource = "cloud" as const;
  available: boolean;
  unavailableReason?: string;
  private cfg: OpenAiCompatConfig;

  constructor(cfg: OpenAiCompatConfig) {
    this.cfg = cfg;
    this.key = cfg.key;
    this.name = cfg.name;
    // `available` is a static hint; runtime uses resolveKey()
    this.available = Boolean(cfg.envVar && process.env[cfg.envVar]);
    if (!this.available) this.unavailableReason = `${cfg.envVar || "credential"} not configured`;
  }

  listModels() {
    return this.cfg.models;
  }

  resolveKey() {
    return resolveApiKey(this.key, this.cfg.envVar);
  }

  private headers(apiKey: string): Record<string, string> {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(this.cfg.extraHeaders?.(apiKey) || {}),
    };
  }

  private body(req: ChatRequest, model: string, stream: boolean) {
    const messages = req.systemPrompt
      ? [{ role: "system", content: req.systemPrompt }, ...req.messages]
      : req.messages;
    return JSON.stringify({
      model,
      messages,
      temperature: req.temperature,
      max_tokens: req.maxTokens,
      stream,
    });
  }

  async generate(req: ChatRequest, apiKey: string): Promise<ChatResult> {
    const model = req.model || this.cfg.models[0].key;
    const res = await fetch(`${this.cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: this.headers(apiKey),
      body: this.body(req, model, false),
      signal: req.signal,
    });
    if (!res.ok) throw await toError(res);
    const json: any = await res.json();
    return {
      content: json?.choices?.[0]?.message?.content ?? "",
      meta: {
        provider: this.key,
        model,
        executionSource: "cloud",
        usage: {
          inputTokens: json?.usage?.prompt_tokens,
          outputTokens: json?.usage?.completion_tokens,
        },
        finishReason: json?.choices?.[0]?.finish_reason,
      },
    };
  }

  async *stream(
    req: ChatRequest,
    apiKey: string
  ): AsyncGenerator<string, ChatMeta, unknown> {
    const model = req.model || this.cfg.models[0].key;
    const res = await fetch(`${this.cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { ...this.headers(apiKey), Accept: "text/event-stream" },
      body: this.body(req, model, true),
      signal: req.signal,
    });
    if (!res.ok || !res.body) throw await toError(res);
    return yield* consumeSse(res.body, this.key, model);
  }

  async testConnection(opts: {
    model: string;
    apiKey: string;
    signal?: AbortSignal;
  }): Promise<ProviderTestOutput> {
    const start = Date.now();
    try {
      const res = await fetch(`${this.cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: this.headers(opts.apiKey),
        body: JSON.stringify({
          model: opts.model,
          messages: [{ role: "user", content: "ping" }],
          max_tokens: 1,
          stream: false,
        }),
        signal: opts.signal,
      });
      const latencyMs = Date.now() - start;
      if (res.ok) {
        return { ok: true, httpStatus: res.status, latencyMs };
      }
      const cat = categorizeStatus(res.status);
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

/** Shared SSE consumer for OpenAI-compatible streaming. */
async function* consumeSse(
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
    return { provider, model, executionSource: "cloud", usage, finishReason };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* noop */
    }
  }
}

async function toError(res: Response): Promise<ProviderError> {
  const text = await res.text().catch(() => "");
  if (res.status === 401)
    return new ProviderError(text || "Invalid credentials", "invalid_credentials", 401);
  if (res.status === 429)
    return new ProviderError(text || "Rate limited", "rate_limited", 429);
  if (res.status === 404)
    return new ProviderError(text || "Model unavailable", "model_unavailable", 404);
  return new ProviderError(text || "Provider error", "provider_outage", res.status);
}

function categorizeStatus(status: number): ProviderTestOutput["errorCategory"] {
  if (status === 401 || status === 403) return "invalid_credentials";
  if (status === 429) return "rate_limited";
  if (status === 404) return "model_unavailable";
  return "unknown";
}

/** Strip anything that looks like a key/auth value from an error string. */
function safeError(msg: string): string {
  if (!msg) return "Request failed";
  // Truncate + redact bearer tokens / long hex strings.
  let cleaned = msg
    .replace(/Bearer [A-Za-z0-9._-]+/gi, "Bearer [redacted]")
    .replace(/sk-[A-Za-z0-9]{8,}/g, "sk-[redacted]")
    .replace(/[A-Za-z0-9_-]{40,}/g, "[redacted]");
  if (cleaned.length > 240) cleaned = cleaned.slice(0, 240) + "…";
  return cleaned;
}

export { safeError };
