import type {
  DiscoveryAdapter,
  DiscoveredModel,
  ModelDetail,
  ModelSource,
  SearchFilters,
  SearchResult,
} from "../types";

/**
 * Hugging Face Hub adapter — uses the official public Hub API.
 * Server-side only. Supports HF_TOKEN for higher rate limits (optional).
 * https://huggingface.co/docs/hub/api
 */

const BASE = "https://huggingface.co/api";

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (process.env.HF_TOKEN) headers["Authorization"] = `Bearer ${process.env.HF_TOKEN}`;
  return headers;
}

// HF pipeline_tag → capability mapping
const PIPELINE_CAPABILITY: Record<string, string> = {
  "text-generation": "chat",
  "text2text-generation": "chat",
  "conversational": "chat",
  "feature-extraction": "embeddings",
  "sentence-similarity": "embeddings",
  "image-classification": "vision",
  "image-feature-extraction": "vision",
  "object-detection": "vision",
  "image-segmentation": "vision",
  "text-to-image": "image",
  "image-to-text": "vision",
  "automatic-speech-recognition": "audio",
  "text-to-speech": "audio",
  "text-to-video": "multimodal",
  "visual-question-anserving": "multimodal",
  "document-question-answering": "multimodal",
};

function inferCapabilities(id: string, tags: string[], pipelineTag?: string): string[] {
  const caps = new Set<string>();
  if (pipelineTag && PIPELINE_CAPABILITY[pipelineTag]) {
    caps.add(PIPELINE_CAPABILITY[pipelineTag]);
  }
  const idLower = id.toLowerCase();
  if (/instruct|chat|conversational/.test(idLower)) caps.add("chat");
  if (/code|coder|coding/.test(idLower)) caps.add("coding");
  if (/vision|vl|multimodal/.test(idLower)) caps.add("vision");
  if (/embed/.test(idLower)) caps.add("embeddings");
  for (const t of tags) {
    const lt = t.toLowerCase();
    if (PIPELINE_CAPABILITY[lt]) caps.add(PIPELINE_CAPABILITY[lt]);
    if (lt.includes("code") || lt.includes("coding")) caps.add("coding");
    if (lt.includes("reason") || lt.includes("math")) caps.add("reasoning");
    if (lt.includes("vision") || lt.includes("image")) caps.add("vision");
    if (lt.includes("embed")) caps.add("embeddings");
    if (lt.includes("moe") || lt.includes("mixture")) caps.add("reasoning");
    if (lt.includes("multimodal")) caps.add("multimodal");
    if (lt.includes("audio") || lt.includes("speech") || lt.includes("whisper")) caps.add("audio");
    if (lt.includes("chat") || lt.includes("instruct") || lt.includes("conversational")) caps.add("chat");
  }
  return Array.from(caps);
}

function inferFormats(tags: string[], siblings?: { rfilename: string }[]): string[] {
  const formats = new Set<string>();
  for (const s of siblings || []) {
    const name = s.rfilename.toLowerCase();
    if (name.endsWith(".gguf")) formats.add("GGUF");
    if (name.endsWith(".safetensors")) formats.add("safetensors");
    if (name.endsWith(".bin") || name.endsWith(".pt") || name.endsWith(".pth")) formats.add("pytorch");
    if (name.endsWith(".onnx")) formats.add("onnx");
    if (name.endsWith(".ot")) formats.add("openvino");
    if (name.endsWith(".flax") || name.endsWith(".msgpack")) formats.add("flax");
  }
  for (const t of tags) {
    if (t.toLowerCase() === "gguf") formats.add("GGUF");
    if (t.toLowerCase() === "safetensors") formats.add("safetensors");
    if (t.toLowerCase() === "pytorch") formats.add("pytorch");
    if (t.toLowerCase() === "onnx") formats.add("onnx");
  }
  return Array.from(formats);
}

function inferParameterSize(id: string, tags: string[]): string | null {
  // Look in id and tags for patterns like "7b", "13b", "1.5b", "70b"
  const candidates = [id.toLowerCase(), ...tags.map((t) => t.toLowerCase())];
  for (const c of candidates) {
    const m = c.match(/(\d+(?:\.\d+)?)\s*b\b/);
    if (m) return `${m[1]}B`;
    const m2 = c.match(/(\d+(?:\.\d+)?)\s*m\b/);
    if (m2) return `${m2[1]}M`;
  }
  return null;
}

function inferQuantization(tags: string[], siblings?: { rfilename: string }[]): string | null {
  for (const t of tags) {
    const lt = t.toLowerCase();
    if (/q[0-9](_[a-z]+)*|f16|f32|fp16|bf16|int4|int8/.test(lt)) return lt;
  }
  for (const s of siblings || []) {
    const m = s.rfilename.match(/\.([QqIiFf][0-9_A-Za-z]+)\.gguf$/);
    if (m) return m[1];
  }
  return null;
}

function inferLanguages(tags: string[]): string[] {
  const langs: string[] = [];
  for (const t of tags) {
    if (/^[a-z]{2}$/.test(t) && t !== "py" && t !== "js" && t !== "go") {
      langs.push(t);
    }
    if (t.startsWith("language:")) langs.push(t.slice(9));
  }
  return Array.from(new Set(langs));
}

function mapModel(raw: any): DiscoveredModel {
  const id: string = raw.id || raw.modelId || "";
  const author = id.split("/")[0] || null;
  const tags: string[] = raw.tags || [];
  const siblings = raw.siblings;
  const pipelineTag = raw.pipeline_tag;
  const lastModified = raw.lastModified || raw.last_modified || null;
  return {
    source: "huggingface",
    externalId: id,
    name: id.split("/").pop() || id,
    author,
    description: raw.cardData?.description || raw.description || null,
    capabilities: inferCapabilities(id, tags, pipelineTag),
    formats: inferFormats(tags, siblings),
    parameterSize: inferParameterSize(id, tags),
    quantization: inferQuantization(tags, siblings),
    languages: inferLanguages(tags),
    downloads: typeof raw.downloads === "number" ? raw.downloads : null,
    likes: typeof raw.likes === "number" ? raw.likes : null,
    license: raw.cardData?.license || null,
    lastModified,
    tags,
    url: `https://huggingface.co/${id}`,
    raw: { pipelineTag, library: raw.library_name },
  };
}

export class HuggingFaceAdapter implements DiscoveryAdapter {
  readonly source: ModelSource = "huggingface";
  readonly name = "Hugging Face";

  async search(filters: SearchFilters): Promise<SearchResult> {
    const limit = Math.min(filters.limit || 24, 100);
    const page = filters.page || 1;
    const params = new URLSearchParams();
    if (filters.q) params.set("search", filters.q);
    params.set("limit", String(limit));
    params.set("full", "true");

    // Map sort
    const sortMap: Record<string, string> = {
      downloads: "downloads",
      popularity: "likes",
      recent: "lastModified",
      relevance: "downloads",
    };
    if (filters.sort && filters.sort !== "relevance") {
      params.set("sort", sortMap[filters.sort] || "downloads");
      params.set("direction", filters.sort === "recent" ? "desc" : "desc");
    }

    // Capability → pipeline_tag filter (HF supports pipeline_tag filter)
    if (filters.capability) {
      const pipe = this.capabilityToPipeline(filters.capability);
      if (pipe) params.set("pipeline_tag", pipe);
    }
    // Format filter via tags isn't directly supported; we post-filter.
    // Language filter via tags not supported in API; post-filter.

    const url = `${BASE}/models?${params.toString()}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(url, {
        headers: { ...authHeaders(), Accept: "application/json" },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Hugging Face API returned ${res.status}`);
      }
      const data: any[] = await res.json();
      let items = data.map(mapModel);

      // Post-filters (HF API doesn't support these directly)
      if (filters.format) {
        items = items.filter((m) => m.formats.includes(filters.format!));
      }
      if (filters.language) {
        items = items.filter((m) => m.languages.includes(filters.language!));
      }
      if (filters.parameterSize) {
        items = items.filter((m) =>
          m.parameterSize?.toLowerCase().includes(filters.parameterSize!.toLowerCase().replace("b", ""))
        );
      }
      if (filters.quantization) {
        items = items.filter((m) =>
          m.quantization?.toLowerCase().includes(filters.quantization!.toLowerCase())
        );
      }

      return {
        items,
        total: null,
        page,
        limit,
        hasMore: data.length === limit,
      };
    } catch (e: any) {
      if (e?.name === "AbortError") {
        return { items: [], total: 0, page, limit, hasMore: false };
      }
      throw e;
    } finally {
      clearTimeout(timeout);
    }
  }

  async detail(externalId: string): Promise<ModelDetail | null> {
    // externalId is a repo_id like "mistralai/Mistral-7B-Instruct-v0.3".
    // Do NOT encodeURIComponent the "/" — HF expects it literal in the path.
    const url = `${BASE}/models/${externalId}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(url, {
        headers: { ...authHeaders(), Accept: "application/json" },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const raw: any = await res.json();
      const base = mapModel(raw);
      const files = (raw.siblings || []).map((s: any) => ({ path: s.rfilename, size: s.size }));
      // Fetch model card (README) best-effort
      let modelCard: string | null = null;
      try {
        const cardRes = await fetch(
          `https://huggingface.co/${externalId}/raw/main/README.md`,
          { signal: controller.signal }
        );
        if (cardRes.ok) modelCard = await cardRes.text();
      } catch {
        /* ignore */
      }
      return {
        ...base,
        modelCard,
        files,
        pipelineTag: raw.pipeline_tag || null,
        libraryName: raw.library_name || null,
        raw: { ...base.raw, config: raw.config ? { model_type: raw.config?.model_type } : null },
      };
    } catch (e: any) {
      if (e?.name === "AbortError") return null;
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  private capabilityToPipeline(cap: string): string | null {
    const reverse: Record<string, string> = {
      chat: "text-generation",
      embeddings: "feature-extraction",
      vision: "image-classification",
      image: "text-to-image",
      audio: "automatic-speech-recognition",
    };
    return reverse[cap] || null;
  }
}
