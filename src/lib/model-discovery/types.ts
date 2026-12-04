/** Unified model discovery types shared by all adapters. */

export type ModelSource = "huggingface" | "ollama";

export type Capability =
  | "chat"
  | "coding"
  | "reasoning"
  | "vision"
  | "embeddings"
  | "text-generation"
  | "image"
  | "audio"
  | "multimodal";

export type DiscoveredModel = {
  source: ModelSource;
  externalId: string; // repo_id (HF) or model name (Ollama)
  name: string;
  author: string | null;
  description: string | null;
  capabilities: string[];
  formats: string[]; // GGUF, safetensors, pytorch, ...
  parameterSize: string | null; // "7B", "13B", "1.5B"
  quantization: string | null; // "Q4_K_M", "f16"
  languages: string[];
  downloads: number | null;
  likes: number | null;
  license: string | null;
  lastModified: string | null;
  tags: string[];
  url: string;
  raw?: Record<string, unknown>; // select raw metadata for detail view
};

export type SearchFilters = {
  q?: string;
  source?: ModelSource | "all";
  capability?: string; // single capability filter
  format?: string;
  parameterSize?: string;
  quantization?: string;
  language?: string;
  sort?: "relevance" | "popularity" | "downloads" | "recent";
  page?: number;
  limit?: number;
};

export type SearchResult = {
  items: DiscoveredModel[];
  total: number | null; // null if unknown
  page: number;
  limit: number;
  hasMore: boolean;
};

export type ModelDetail = DiscoveredModel & {
  modelCard?: string | null; // markdown model card (HF)
  files?: { path: string; size?: number }[];
  pipelineTag?: string | null;
  libraryName?: string | null;
};

export type DiscoveryAdapter = {
  readonly source: ModelSource;
  readonly name: string;
  search(filters: SearchFilters): Promise<SearchResult>;
  detail(externalId: string): Promise<ModelDetail | null>;
};
