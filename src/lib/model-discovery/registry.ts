import type { DiscoveryAdapter, ModelSource } from "./types";
import { HuggingFaceAdapter } from "./adapters/huggingface";
import { OllamaAdapter } from "./adapters/ollama";

/**
 * Discovery adapter registry. Adding a repository = register one instance here.
 * The Discover UI + API never need to change.
 */
const ADAPTERS: DiscoveryAdapter[] = [
  new HuggingFaceAdapter(),
  new OllamaAdapter(),
  // Future: new ReplicateAdapter(), new TogetherAdapter(), ...
];

export function getDiscoveryAdapter(source: ModelSource): DiscoveryAdapter | undefined {
  return ADAPTERS.find((a) => a.source === source);
}

export function listDiscoveryAdapters(): DiscoveryAdapter[] {
  return ADAPTERS;
}

export const DISCOVERY_SOURCES = ADAPTERS.map((a) => ({
  source: a.source,
  name: a.name,
}));
