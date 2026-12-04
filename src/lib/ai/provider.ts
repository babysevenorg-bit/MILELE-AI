import type { AiProvider, ModelDescriptor, ProviderDescriptor } from "@/lib/ai/types";
import { MileleCloudProvider } from "./providers/milele-cloud";
import { NvidiaProvider, OpenRouterProvider } from "./providers/nvidia";

/**
 * Provider registry. Adding a provider = register one class here.
 * The chat UI never needs to change — it discovers providers + models from this.
 */
const PROVIDERS: AiProvider[] = [
  new MileleCloudProvider(),
  new NvidiaProvider(),
  new OpenRouterProvider(),
  // Future: OpenAIProvider, GeminiProvider, ...
];

export function getProvider(key: string): AiProvider | undefined {
  return PROVIDERS.find((p) => p.key === key);
}

/** The default provider used when a user has no preference. */
export function getDefaultProvider(): AiProvider {
  // Prefer an available external provider for the "multi-provider" narrative,
  // but always fall back to the always-on MILELE Cloud.
  const external = PROVIDERS.find(
    (p) => p.key !== "milele-cloud" && p.available
  );
  return external || PROVIDERS[0];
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
