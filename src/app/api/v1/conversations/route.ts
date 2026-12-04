import { NextRequest } from "next/server";
import { requireUser } from "@/lib/session";
import { createConversationSchema } from "@/schemas";
import {
  listConversations,
  createConversation,
} from "@/server/services/conversation.service";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await requireUser();
    const convs = await listConversations(ctx.user.id);
    return ok(convs);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = createConversationSchema.parse(body);
    const conv = await createConversation(ctx.user.id, parsed);
    return ok(conv, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
