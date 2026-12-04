import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { recordDownload } from "@/server/services/discovery.service";
import { ok, handleApiError } from "@/lib/api-response";

const schema = z.object({
  source: z.enum(["huggingface", "ollama"]),
  externalId: z.string().min(1),
  fileName: z.string().min(1),
  fileSize: z.number().optional(),
});

/** Record a download initiation + resolve the direct download URL. */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = schema.parse(body);
    const result = await recordDownload(ctx.user.id, parsed);
    return ok(result, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
