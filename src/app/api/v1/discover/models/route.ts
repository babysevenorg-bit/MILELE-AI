import { NextRequest } from "next/server";
import { discoverSearch } from "@/server/services/discovery.service";
import { ok, handleApiError } from "@/lib/api-response";
import { apiRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const rl = apiRateLimit("discover", "general");
    if (!rl.ok) return ok({ items: [], total: 0, page: 1, limit: 24, hasMore: false });

    const sp = req.nextUrl.searchParams;
    const result = await discoverSearch({
      q: sp.get("q") || undefined,
      source: (sp.get("source") as any) || "all",
      capability: sp.get("capability") || undefined,
      format: sp.get("format") || undefined,
      parameterSize: sp.get("parameterSize") || undefined,
      quantization: sp.get("quantization") || undefined,
      language: sp.get("language") || undefined,
      sort: (sp.get("sort") as any) || "relevance",
      page: Number(sp.get("page")) || 1,
      limit: Number(sp.get("limit")) || 24,
    });
    return ok(result);
  } catch (e) {
    return handleApiError(e);
  }
}
