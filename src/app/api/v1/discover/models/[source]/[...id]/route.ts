import { NextRequest } from "next/server";
import { discoverDetail } from "@/server/services/discovery.service";
import { ok, handleApiError } from "@/lib/api-response";

type Params = { params: Promise<{ source: string; id: string[] }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { source, id } = await params;
    const externalId = id.join("/");
    const detail = await discoverDetail(source as any, externalId);
    if (!detail) return ok(null, 404);
    return ok(detail);
  } catch (e) {
    return handleApiError(e);
  }
}
