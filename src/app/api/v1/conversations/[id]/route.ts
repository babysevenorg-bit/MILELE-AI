import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { updateConversationSchema } from "@/schemas";
import {
  getOwnedConversation,
  updateConversation,
  deleteConversation,
} from "@/server/services/conversation.service";
import { ok, handleApiError } from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireUser();
    const { id } = await params;
    const conv = await getOwnedConversation(id, ctx.user.id);
    return ok({
      id: conv.id,
      title: conv.title,
      providerId: conv.providerId,
      modelId: conv.modelId,
      pinned: conv.pinned,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
    });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = updateConversationSchema.parse(body);
    const conv = await updateConversation(ctx.user.id, id, parsed);
    return ok(conv);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireUser();
    const { id } = await params;
    await deleteConversation(ctx.user.id, id);
    return ok({ deleted: true });
  } catch (e) {
    return handleApiError(e);
  }
}
