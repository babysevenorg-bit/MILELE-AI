import { discoverFeatured } from "@/server/services/discovery.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const featured = await discoverFeatured();
    return ok(featured);
  } catch (e) {
    return handleApiError(e);
  }
}
