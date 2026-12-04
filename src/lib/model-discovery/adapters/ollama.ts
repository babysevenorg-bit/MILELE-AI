import * as cheerio from "cheerio";
import type {
  DiscoveryAdapter,
  DiscoveredModel,
  ModelDetail,
  ModelSource,
  SearchFilters,
  SearchResult,
} from "../types";

/**
 * Ollama Library adapter. Ollama exposes model data via HTML pages
 * (https://ollama.com/search, https://ollama.com/library/{name}). We parse
 * the HTML with cheerio. Resilient: returns what it can, never crashes.
 */

const BASE = "https://ollama.com";

// Ollama capability badge → unified capability
const CAP_MAP: Record<string, string> = {
  chat: "chat",
  conversation: "chat",
  instruct: "chat",
  code: "coding",
  coding: "coding",
  reasoning: "reasoning",
  math: "reasoning",
  vision: "vision",
  image: "vision",
  embedding: "embeddings",
  embeddings: "embeddings",
  tools: "reasoning",
};

function parsePulls(text: string): number | null {
  if (!text) return null;
  const m = text.match(/([\d.]+)\s*([KkMm]?)/);
  if (!m) return null;
  const num = parseFloat(m[1]);
  const unit = m[2].toLowerCase();
  if (unit === "k") return Math.round(num * 1000);
  if (unit === "m") return Math.round(num * 1_000_000);
  return Math.round(num);
}

function inferParamSize(name: string): string | null {
  const m = name.toLowerCase().match(/(\d+(?:\.\d+)?)b\b/);
  if (m) return `${m[1]}B`;
  return null;
}

export class OllamaAdapter implements DiscoveryAdapter {
  readonly source: ModelSource = "ollama";
  readonly name = "Ollama";

  async search(filters: SearchFilters): Promise<SearchResult> {
    const limit = Math.min(filters.limit || 24, 50);
    const page = filters.page || 1;
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.capability) {
      const c = filters.capability === "embeddings" ? "embedding" : filters.capability;
      params.set("c", c);
    }
    // Ollama search doesn't support sort params via query; we sort client-side.
    const url = `${BASE}/search?${params.toString()}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(url, {
        headers: { Accept: "text/html", "User-Agent": "MILELE-AI-Discovery/1.0" },
        signal: controller.signal,
      });
      if (!res.ok) {
        return { items: [], total: 0, page, limit, hasMore: false };
      }
      const html = await res.text();
      const items = this.parseSearchHtml(html);

      // Post-filters
      let filtered = items;
      if (filters.format) {
        filtered = filtered.filter((m) => m.formats.includes(filters.format!));
      }
      if (filters.quantization) {
        filtered = filtered.filter((m) =>
          m.quantization?.toLowerCase().includes(filters.quantization!.toLowerCase())
        );
      }
      if (filters.parameterSize) {
        filtered = filtered.filter((m) =>
          m.parameterSize?.toLowerCase().includes(filters.parameterSize!.toLowerCase().replace("b", ""))
        );
      }

      // Sort
      const sort = filters.sort || "relevance";
      filtered.sort((a, b) => {
        if (sort === "downloads") return (b.downloads || 0) - (a.downloads || 0);
        if (sort === "popularity") return (b.downloads || 0) - (a.downloads || 0);
        if (sort === "recent") {
          return (b.lastModified || "").localeCompare(a.lastModified || "");
        }
        return (b.downloads || 0) - (a.downloads || 0);
      });

      const paged = filtered.slice((page - 1) * limit, page * limit);
      return {
        items: paged,
        total: filtered.length,
        page,
        limit,
        hasMore: page * limit < filtered.length,
      };
    } catch (e: any) {
      if (e?.name === "AbortError") {
        return { items: [], total: 0, page, limit, hasMore: false };
      }
      return { items: [], total: 0, page, limit, hasMore: false };
    } finally {
      clearTimeout(timeout);
    }
  }

  private parseSearchHtml(html: string): DiscoveredModel[] {
    const $ = cheerio.load(html);
    const models: DiscoveredModel[] = [];
    // Each model card is an <li> containing a link to /library/{name}
    $('li a[href^="/library/"]').each((_, el) => {
      const $a = $(el);
      const href = $a.attr("href") || "";
      const name = href.replace("/library/", "").split("?")[0].split("#")[0];
      if (!name || name === "library") return;
      const $li = $a.closest("li");
      const text = $li.text().replace(/\s+/g, " ").trim();

      // Capabilities from badges inside the li
      const caps = new Set<string>();
      $li.find("span, x-badge").each((__, b) => {
        const t = $(b).text().trim().toLowerCase();
        if (CAP_MAP[t]) caps.add(CAP_MAP[t]);
      });
      // Also infer from text
      if (/chat|instruct|conversation/i.test(text)) caps.add("chat");
      if (/code|coding/i.test(text)) caps.add("coding");
      if (/vision|image/i.test(text)) caps.add("vision");
      if (/embed/i.test(text)) caps.add("embeddings");

      // Pulls count
      const pullsMatch = text.match(/([\d.]+\s*[KkMm]?)\s*Pulls/i) || text.match(/([\d.]+)\s*(K|M)?/i);
      const downloads = pullsMatch ? parsePulls(pullsMatch[1] + (pullsMatch[2] || "")) : null;

      // Description: the largest text block after the name
      const desc = $li.find("p").first().text().trim() || null;

      const paramSize = inferParamSize(name);

      // Avoid duplicates
      if (models.find((m) => m.externalId === name)) return;
      models.push({
        source: "ollama",
        externalId: name,
        name,
        author: "library",
        description: desc,
        capabilities: Array.from(caps),
        formats: ["GGUF"],
        parameterSize: paramSize,
        quantization: null,
        languages: [],
        downloads,
        likes: null,
        license: null,
        lastModified: null,
        tags: Array.from(caps),
        url: `${BASE}/library/${name}`,
      });
    });
    return models;
  }

  async detail(externalId: string): Promise<ModelDetail | null> {
    const url = `${BASE}/library/${encodeURIComponent(externalId)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(url, {
        headers: { Accept: "text/html", "User-Agent": "MILELE-AI-Discovery/1.0" },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const html = await res.text();
      const $ = cheerio.load(html);

      // Parse tags from the model page (available sizes like 8b, 70b)
      const tags: string[] = [];
      $('a[href*="/library/"]').each((_, el) => {
        const href = $(el).attr("href") || "";
        const m = href.match(/\/library\/[^/]+:([a-z0-9_]+)/);
        if (m) tags.push(m[1]);
      });

      const caps = new Set<string>();
      $('span, x-badge').each((__, b) => {
        const t = $(b).text().trim().toLowerCase();
        if (CAP_MAP[t]) caps.add(CAP_MAP[t]);
      });

      const description = $("p").first().text().trim() || null;
      const pullsText = $("body").text().replace(/\s+/g, " ");
      const pullsMatch = pullsText.match(/([\d.]+\s*[KkMm]?)\s*Pulls/i);
      const downloads = pullsMatch ? parsePulls(pullsMatch[1]) : null;

      return {
        source: "ollama",
        externalId,
        name: externalId,
        author: "library",
        description,
        capabilities: Array.from(caps),
        formats: ["GGUF"],
        parameterSize: inferParamSize(externalId),
        quantization: tags.find((t) => /q[0-9]|f16|bf16|fp16/i.test(t)) || null,
        languages: [],
        downloads,
        likes: null,
        license: null,
        lastModified: null,
        tags,
        url,
        modelCard: description,
        files: tags.map((t) => ({ path: `${externalId}:${t}` })),
        pipelineTag: null,
        libraryName: "ollama",
      };
    } catch (e: any) {
      if (e?.name === "AbortError") return null;
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
