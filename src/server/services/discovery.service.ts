import { db } from "@/lib/db";
import { getDiscoveryAdapter, listDiscoveryAdapters } from "@/lib/model-discovery/registry";
import type { DiscoveredModel, ModelDetail, ModelSource, SearchFilters, SearchResult } from "@/lib/model-discovery/types";
/** Search across adapters (fan-out when source=all). Caches results. */
export async function discoverSearch(filters: SearchFilters): Promise<SearchResult> {
  const sources: ModelSource[] =
    !filters.source || filters.source === "all"
      ? listDiscoveryAdapters().map((a) => a.source)
      : [filters.source];

  const results = await Promise.all(
    sources.map((s) => {
      const adapter = getDiscoveryAdapter(s);
      if (!adapter) return Promise.resolve({ items: [], total: 0, page: 1, limit: 0, hasMore: false } as SearchResult);
      return adapter.search(filters).catch(() => ({
        items: [],
        total: 0,
        page: filters.page || 1,
        limit: filters.limit || 24,
        hasMore: false,
      } as SearchResult));
    })
  );

  const merged = results.flatMap((r) => r.items);

  // Global sort across merged results
  const sort = filters.sort || "relevance";
  merged.sort((a, b) => {
    if (sort === "downloads" || sort === "popularity") return (b.downloads || 0) - (a.downloads || 0);
    if (sort === "recent") return (b.lastModified || "").localeCompare(a.lastModified || "");
    // relevance: downloads then likes
    return (b.downloads || 0) - (a.downloads || 0);
  });

  // Pagination across merged set
  const limit = filters.limit || 24;
  const page = filters.page || 1;
  const start = (page - 1) * limit;
  const paged = merged.slice(start, start + limit);

  // Cache results (best-effort, non-blocking)
  cacheModels(paged).catch(() => {});

  return {
    items: paged,
    total: merged.length,
    page,
    limit,
    hasMore: start + limit < merged.length,
  };
}

/** Get full detail for a model from its adapter. Caches the detail. */
export async function discoverDetail(
  source: ModelSource,
  externalId: string
): Promise<ModelDetail | null> {
  const adapter = getDiscoveryAdapter(source);
  if (!adapter) return null;
  const detail = await adapter.detail(externalId).catch(() => null);
  if (detail) {
    cacheModels([detail]).catch(() => {});
  }
  return detail;
}

/**
 * Featured models — fetched LIVE from each adapter (popular by downloads).
 * Never hardcoded. The queries are curated ("popular", no search term) but the
 * results are real-time from Hugging Face + Ollama.
 */
export async function discoverFeatured(): Promise<DiscoveredModel[]> {
  const results = await Promise.all(
    listDiscoveryAdapters().map((adapter) =>
      adapter
        .search({ sort: "downloads", limit: 6 })
        .then((r) => r.items)
        .catch(() => [] as DiscoveredModel[])
    )
  );
  const merged = results.flat().sort((a, b) => (b.downloads || 0) - (a.downloads || 0)).slice(0, 12);

  // Mark as featured in cache
  if (merged.length) {
    cacheModels(merged, true).catch(() => {});
  }
  return merged;
}

/** Recently discovered models — from cache, ordered by lastSeenAt. */
export async function discoverRecent(limit = 12): Promise<DiscoveredModel[]> {
  const rows = await db.discoveredModel.findMany({
    orderBy: { lastSeenAt: "desc" },
    take: Math.min(limit, 50),
  });
  return rows.map(rowToModel);
}

/** Cache discovered models in the DB (upsert, update lastSeenAt). */
async function cacheModels(models: DiscoveredModel[], featured = false): Promise<void> {
  for (const m of models) {
    try {
      await db.discoveredModel.upsert({
        where: { source_externalId: { source: m.source, externalId: m.externalId } },
        update: {
          name: m.name,
          author: m.author,
          description: m.description,
          capabilities: JSON.stringify(m.capabilities),
          formats: JSON.stringify(m.formats),
          parameterSize: m.parameterSize,
          quantization: m.quantization,
          languages: JSON.stringify(m.languages),
          downloads: m.downloads,
          likes: m.likes,
          license: m.license,
          lastModified: m.lastModified ? new Date(m.lastModified) : null,
          tags: JSON.stringify(m.tags),
          url: m.url,
          ...(featured ? { featured: true } : {}),
          lastSeenAt: new Date(),
        },
        create: {
          source: m.source,
          externalId: m.externalId,
          name: m.name,
          author: m.author,
          description: m.description,
          capabilities: JSON.stringify(m.capabilities),
          formats: JSON.stringify(m.formats),
          parameterSize: m.parameterSize,
          quantization: m.quantization,
          languages: JSON.stringify(m.languages),
          downloads: m.downloads,
          likes: m.likes,
          license: m.license,
          lastModified: m.lastModified ? new Date(m.lastModified) : null,
          tags: JSON.stringify(m.tags),
          url: m.url,
          featured,
          lastSeenAt: new Date(),
        },
      });
    } catch {
      /* ignore cache errors */
    }
  }
}

function rowToModel(row: any): DiscoveredModel {
  return {
    source: row.source,
    externalId: row.externalId,
    name: row.name,
    author: row.author,
    description: row.description,
    capabilities: safeArray(row.capabilities),
    formats: safeArray(row.formats),
    parameterSize: row.parameterSize,
    quantization: row.quantization,
    languages: safeArray(row.languages),
    downloads: row.downloads,
    likes: row.likes,
    license: row.license,
    lastModified: row.lastModified ? row.lastModified.toISOString() : null,
    tags: safeArray(row.tags),
    url: row.url,
  };
}

function safeArray(s: string | null): string[] {
  if (!s) return [];
  try {
    const a = JSON.parse(s);
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Downloads — record initiations + resolve direct URLs + history
// ---------------------------------------------------------------------------

/**
 * Record a download initiation and return the direct download URL.
 * HF: resolves to the Hugging Face CDN resolve URL (browser downloads directly).
 * Ollama: returns null (pulls are local via the Ollama daemon, not a file URL).
 */
export async function recordDownload(
  userId: string,
  input: { source: ModelSource; externalId: string; fileName: string; fileSize?: number | null }
): Promise<{ downloadId: string; downloadUrl: string | null }> {
  const rec = await db.modelDownload.create({
    data: {
      userId,
      source: input.source,
      externalId: input.externalId,
      fileName: input.fileName,
      fileSize: input.fileSize ? BigInt(input.fileSize) : null,
      status: "initiated",
    },
  });

  let downloadUrl: string | null = null;
  if (input.source === "huggingface") {
    // HF resolve endpoint serves the actual file (with CDN + redirect).
    downloadUrl = `https://huggingface.co/${input.externalId}/resolve/main/${input.fileName}`;
  }

  return { downloadId: rec.id, downloadUrl };
}

/** Mark a download as completed (best-effort, called when the browser finishes). */
export async function completeDownload(userId: string, downloadId: string): Promise<void> {
  await db.modelDownload
    .updateMany({ where: { id: downloadId, userId }, data: { status: "completed" } })
    .catch(() => {});
}

/** A user's download history (newest first). */
export async function listDownloads(userId: string, limit = 20): Promise<any[]> {
  const rows = await db.modelDownload.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: Math.min(limit, 100),
  });
  return rows.map((r) => ({
    id: r.id,
    source: r.source,
    externalId: r.externalId,
    fileName: r.fileName,
    fileSize: r.fileSize ? Number(r.fileSize) : null,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  }));
}
