import { db } from "@/lib/db";
import { AuthError } from "@/lib/session";
import type { ConversationDto, MessageDto } from "@/types";

/** Assert a conversation belongs to a user; return it. */
export async function getOwnedConversation(
  conversationId: string,
  userId: string
) {
  const conv = await db.conversation.findUnique({
    where: { id: conversationId },
  });
  if (!conv || conv.userId !== userId) {
    throw new AuthError("Conversation not found", 404);
  }
  return conv;
}

export async function listConversations(userId: string): Promise<ConversationDto[]> {
  const convs = await db.conversation.findMany({
    where: { userId },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    take: 100,
  });
  // attach last message preview + count
  const ids = convs.map((c) => c.id);
  const lastMessages = await db.message.findMany({
    where: { conversationId: { in: ids } },
    orderBy: { createdAt: "desc" },
  });
  const byConv = new Map<string, MessageDto>();
  const counts = new Map<string, number>();
  for (const m of lastMessages) {
    if (!byConv.has(m.conversationId)) {
      byConv.set(m.conversationId, toMessageDto(m));
    }
    counts.set(m.conversationId, (counts.get(m.conversationId) || 0) + 1);
  }
  return convs.map((c) => ({
    id: c.id,
    title: c.title,
    providerId: c.providerId,
    modelId: c.modelId,
    pinned: c.pinned,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    messageCount: counts.get(c.id) || 0,
    lastMessagePreview: byConv.get(c.id)?.content?.slice(0, 120) ?? null,
  }));
}

export async function createConversation(
  userId: string,
  opts: { title?: string; provider?: string; model?: string } = {}
): Promise<ConversationDto> {
  const conv = await db.conversation.create({
    data: {
      userId,
      title: opts.title?.trim() || "New conversation",
      providerId: opts.provider || null,
      modelId: opts.model || null,
    },
  });
  return {
    id: conv.id,
    title: conv.title,
    providerId: conv.providerId,
    modelId: conv.modelId,
    pinned: conv.pinned,
    createdAt: conv.createdAt.toISOString(),
    updatedAt: conv.updatedAt.toISOString(),
    messageCount: 0,
    lastMessagePreview: null,
  };
}

export async function updateConversation(
  userId: string,
  conversationId: string,
  patch: { title?: string; pinned?: boolean }
) {
  await getOwnedConversation(conversationId, userId);
  const updated = await db.conversation.update({
    where: { id: conversationId },
    data: {
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
    },
  });
  return {
    id: updated.id,
    title: updated.title,
    providerId: updated.providerId,
    modelId: updated.modelId,
    pinned: updated.pinned,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteConversation(userId: string, conversationId: string) {
  await getOwnedConversation(conversationId, userId);
  await db.conversation.delete({ where: { id: conversationId } });
}

export async function listMessages(
  userId: string,
  conversationId: string
): Promise<MessageDto[]> {
  await getOwnedConversation(conversationId, userId);
  const msgs = await db.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
  return msgs.map(toMessageDto);
}

export function toMessageDto(m: {
  id: string;
  conversationId: string;
  role: string;
  content: string;
  provider: string | null;
  model: string | null;
  executionSource: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  status: string;
  errorMessage: string | null;
  createdAt: Date;
}): MessageDto {
  return {
    id: m.id,
    conversationId: m.conversationId,
    role: m.role,
    content: m.content,
    provider: m.provider,
    model: m.model,
    executionSource: m.executionSource,
    inputTokens: m.inputTokens,
    outputTokens: m.outputTokens,
    status: m.status,
    errorMessage: m.errorMessage,
    createdAt: m.createdAt.toISOString(),
  };
}
