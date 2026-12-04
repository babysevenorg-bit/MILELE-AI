import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { listMessages } from "@/server/services/conversation.service";
import { ok, handleApiError } from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireUser();
    const { id } = await params;
    const messages = await listMessages(ctx.user.id, id);
    return ok(messages);
  } catch (e) {
    return handleApiError(e);
  }
}
