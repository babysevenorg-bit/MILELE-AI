import ZAI from "z-ai-web-dev-sdk";
import type {
  AiProvider,
  ChatMeta,
  ChatRequest,
  ChatResult,
  ModelDescriptor,
  ProviderTestOutput,
} from "@/lib/ai/types";
import { ProviderError } from "@/lib/ai/types";

/**
 * MILELE Cloud provider — backed by the z-ai-web-dev-sdk runtime.
 *
 * This is the always-available cloud execution path in this environment.
 * NVIDIA / OpenRouter adapters activate only when their env keys are present.
 * The source badge always reflects the real execution path — no false claims.
 */

const MODELS: ModelDescriptor[] = [
  {
    key: "milele-flash",
    name: "MILELE Flash",
    description:
      "Fast, capable cloud model for everyday writing, code, and reasoning. Low latency streaming.",
    contextWindow: 128_000,
    modalities: ["text"],
    capabilities: ["streaming", "code", "reasoning", "markdown"],
    availability: "cloud",
    platformSupport: { web: true, android: true, ios: true },
    freeTier: true,
    useCases: ["General chat", "Writing", "Code", "Summaries", "Translation"],
  },
  {
    key: "milele-pro",
    name: "MILELE Pro",
    description:
      "Higher-capacity cloud model with extended reasoning for complex, multi-step tasks.",
    contextWindow: 128_000,
    modalities: ["text"],
    capabilities: ["streaming", "code", "reasoning", "markdown", "analysis"],
    availability: "cloud",
    platformSupport: { web: true, android: true, ios: true },
    freeTier: true,
    useCases: ["Research", "Complex reasoning", "Long-form writing", "Planning"],
  },
];

let sdkPromise: Awaited<ReturnType<typeof ZAI.create>> | Promise<Awaited<ReturnType<typeof ZAI.create>>> | null = null;

async function getSdk() {
  if (!sdkPromise) {
    sdkPromise = ZAI.create();
  }
  try {
    return await sdkPromise;
  } catch (e) {
    sdkPromise = null;
    throw new ProviderError(
      "Cloud AI runtime is unavailable.",
      "provider_outage",
      503
    );
  }
}

type NormMessage = { role: "system" | "user" | "assistant"; content: string };

function normalizeMessages(req: ChatRequest): NormMessage[] {
  const messages: NormMessage[] = [];
  if (req.systemPrompt) {
    messages.push({ role: "system", content: req.systemPrompt });
  }
  for (const m of req.messages) {
    messages.push({ role: m.role, content: m.content });
  }
  return messages;
}

/** Parse an SSE byte stream into text deltas + a final meta object. */
async function* consumeSse(
  body: ReadableStream<Uint8Array>,
  modelName: string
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
        if (!line || !line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const json = JSON.parse(payload);
          const delta: string | undefined =
            json?.choices?.[0]?.delta?.content ??
            json?.choices?.[0]?.message?.content;
          if (typeof delta === "string" && delta.length > 0) {
            yield delta;
          }
          if (json?.choices?.[0]?.finish_reason) {
            finishReason = json.choices[0].finish_reason;
          }
          if (json?.usage) {
            usage = {
              inputTokens: json.usage.prompt_tokens ?? json.usage.input_tokens,
              outputTokens:
                json.usage.completion_tokens ?? json.usage.output_tokens,
            };
          }
        } catch {
          // ignore malformed chunk
        }
      }
    }
    return {
      provider: "milele-cloud",
      model: modelName,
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

export class MileleCloudProvider implements AiProvider {
  readonly key = "milele-cloud";
  readonly name = "MILELE Cloud";
  readonly executionSource = "cloud" as const;
  available = true;

  listModels() {
    return MODELS;
  }

  /** MILELE Cloud uses the SDK config, no per-request key. */
  resolveKey() {
    return Promise.resolve("__sdk_managed__" as unknown as string);
  }

  async testConnection(): Promise<ProviderTestOutput> {
    const start = Date.now();
    try {
      const sdk = await getSdk();
      const res: any = await sdk.chat.completions.create({
        messages: [{ role: "user", content: "ping" }],
        thinking: { type: "disabled" },
      });
      const latencyMs = Date.now() - start;
      const ok = Boolean(res?.choices?.[0]?.message?.content !== undefined);
      return { ok, httpStatus: 200, latencyMs };
    } catch (e: any) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        errorCategory: "unknown",
        errorMessage: e?.message || "Cloud runtime unavailable",
      };
    }
  }

  async generate(req: ChatRequest, _apiKey?: string): Promise<ChatResult> {
    const sdk = await getSdk();
    const modelKey = req.model || "milele-flash";
    try {
      const res: any = await sdk.chat.completions.create({
        messages: normalizeMessages(req),
        thinking: { type: "disabled" },
        temperature: req.temperature,
        max_tokens: req.maxTokens,
      });
      const content = res?.choices?.[0]?.message?.content ?? "";
      return {
        content,
        meta: {
          provider: this.key,
          model: modelKey,
          executionSource: "cloud",
          usage: {
            inputTokens: res?.usage?.prompt_tokens,
            outputTokens: res?.usage?.completion_tokens,
          },
          finishReason: res?.choices?.[0]?.finish_reason,
        },
      };
    } catch (e: any) {
      throw mapError(e);
    }
  }

  async *stream(req: ChatRequest, _apiKey?: string): AsyncGenerator<string, ChatMeta, unknown> {
    const sdk = await getSdk();
    const modelKey = req.model || "milele-flash";
    const thinking =
      modelKey === "milele-pro" ? { type: "enabled" as const } : { type: "disabled" as const };
    let body: ReadableStream<Uint8Array>;
    try {
      body = (await sdk.chat.completions.create({
        messages: normalizeMessages(req),
        stream: true,
        thinking,
        temperature: req.temperature,
        max_tokens: req.maxTokens,
      })) as ReadableStream<Uint8Array>;
    } catch (e: any) {
      throw mapError(e);
    }

    if (!body || typeof (body as any).getReader !== "function") {
      // SDK returned a full JSON object instead of a stream — fall back.
      const json: any = body as any;
      const content = json?.choices?.[0]?.message?.content ?? "";
      yield content;
      return {
        provider: this.key,
        model: modelKey,
        executionSource: "cloud",
        usage: {
          inputTokens: json?.usage?.prompt_tokens,
          outputTokens: json?.usage?.completion_tokens,
        },
        finishReason: json?.choices?.[0]?.finish_reason,
      };
    }

    return yield* consumeSse(body, modelKey);
  }
}

function mapError(e: any): ProviderError {
  const msg = e?.message || "Cloud AI request failed";
  const lower = msg.toLowerCase();
  if (lower.includes("401") || lower.includes("unauthorized") || lower.includes("api key")) {
    return new ProviderError(msg, "invalid_credentials", 401);
  }
  if (lower.includes("429") || lower.includes("rate")) {
    return new ProviderError(msg, "rate_limited", 429);
  }
  if (lower.includes("timeout")) {
    return new ProviderError(msg, "timeout", 504);
  }
  if (lower.includes("fetch") || lower.includes("network")) {
    return new ProviderError(msg, "network", 503);
  }
  return new ProviderError(msg, "unknown", 502);
}
