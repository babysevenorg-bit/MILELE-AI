import { listAllModels } from "@/lib/ai/provider";
import { ok } from "@/lib/api-response";
import type { ModelDto } from "@/types";

export async function GET() {
  const all = listAllModels();
  const dtos: ModelDto[] = all.map(({ provider, model }) => ({
    key: model.key,
    name: model.name,
    description: model.description,
    contextWindow: model.contextWindow,
    modalities: model.modalities,
    capabilities: model.capabilities,
    availability: model.availability,
    platformSupport: model.platformSupport,
    freeTier: model.freeTier,
    useCases: model.useCases,
    providerKey: provider.key,
    providerName: provider.name,
    providerAvailable: provider.available,
  }));
  return ok(dtos);
}
