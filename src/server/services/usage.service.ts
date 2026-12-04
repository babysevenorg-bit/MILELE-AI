import { db } from "@/lib/db";
import type { UsageDto } from "@/types";

export async function recordUsage(input: {
  userId: string;
  provider: string;
  model?: string | null;
  inputTokens?: number;
  outputTokens?: number;
  status: string;
  costEstimate?: number | null;
}) {
  await db.usageRecord.create({
    data: {
      userId: input.userId,
      provider: input.provider,
      model: input.model || null,
      inputTokens: input.inputTokens || 0,
      outputTokens: input.outputTokens || 0,
      status: input.status,
      costEstimate: input.costEstimate ?? null,
    },
  });
}

export async function getUsage(userId: string): Promise<UsageDto> {
  const records = await db.usageRecord.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const totalInput = records.reduce((s, r) => s + r.inputTokens, 0);
  const totalOutput = records.reduce((s, r) => s + r.outputTokens, 0);
  const byProviderMap = new Map<string, { requests: number; tokens: number }>();
  for (const r of records) {
    const entry = byProviderMap.get(r.provider) || { requests: 0, tokens: 0 };
    entry.requests += 1;
    entry.tokens += r.inputTokens + r.outputTokens;
    byProviderMap.set(r.provider, entry);
  }
  return {
    totalRequests: records.length,
    totalInputTokens: totalInput,
    totalOutputTokens: totalOutput,
    byProvider: Array.from(byProviderMap.entries()).map(([provider, v]) => ({
      provider,
      ...v,
    })),
    recent: records.slice(0, 20).map((r) => ({
      id: r.id,
      provider: r.provider,
      model: r.model,
      inputTokens: r.inputTokens,
      outputTokens: r.outputTokens,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}
