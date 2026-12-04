"use client";

import * as React from "react";
import { api } from "@/lib/api-client";
import type { UsageDto } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Zap, Cpu, Cloud, TrendingUp } from "lucide-react";
import { labelForProvider } from "@/components/chat/source-badge";

const PROVIDER_COLORS: Record<string, string> = {
  "milele-cloud": "bg-brand-violet",
  nvidia: "bg-brand-indigo",
  openrouter: "bg-brand-teal",
};

export function UsageView() {
  const [usage, setUsage] = React.useState<UsageDto | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    api
      .get<UsageDto>("/api/v1/usage")
      .then(setUsage)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const totalTokens = (usage?.totalInputTokens ?? 0) + (usage?.totalOutputTokens ?? 0);
  const maxProviderTokens = Math.max(1, ...(usage?.byProvider.map((p) => p.tokens) || [1]));

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-brand-violet" /> Usage
        </h1>
        <p className="text-muted-foreground">
          Cloud AI usage is calculated from trusted server responses — never from the browser.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Total requests" value={loading ? "—" : String(usage?.totalRequests ?? 0)} icon={<Zap className="h-5 w-5" />} />
        <Stat label="Input tokens" value={loading ? "—" : (usage?.totalInputTokens ?? 0).toLocaleString()} icon={<TrendingUp className="h-5 w-5" />} />
        <Stat label="Output tokens" value={loading ? "—" : (usage?.totalOutputTokens ?? 0).toLocaleString()} icon={<Cpu className="h-5 w-5" />} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Cloud className="h-4 w-4 text-brand-violet" /> By provider</CardTitle>
          <CardDescription>Token usage across cloud providers</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="space-y-2">
              {[0, 1].map((i) => (
                <div key={i} className="h-8 rounded bg-muted animate-pulse" />
              ))}
            </div>
          ) : !usage?.byProvider.length ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No usage yet. Start a conversation to see analytics here.
            </p>
          ) : (
            usage.byProvider.map((p) => (
              <div key={p.provider}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{labelForProvider(p.provider)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {p.requests} requests · {p.tokens.toLocaleString()} tokens
                  </span>
                </div>
                <div className="mt-1 h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full ${PROVIDER_COLORS[p.provider] || "bg-brand-violet"}`}
                    style={{ width: `${(p.tokens / maxProviderTokens) * 100}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>Last 20 AI requests</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 rounded bg-muted animate-pulse" />
              ))}
            </div>
          ) : !usage?.recent.length ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No recent activity.</p>
          ) : (
            <div className="space-y-1">
              {usage.recent.map((r) => (
                <div key={r.id} className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">
                  <span className={`h-2 w-2 rounded-full ${PROVIDER_COLORS[r.provider] || "bg-brand-violet"}`} />
                  <span className="font-medium">{labelForProvider(r.provider)}</span>
                  <span className="text-muted-foreground truncate">{r.model}</span>
                  <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                    {(r.inputTokens + r.outputTokens).toLocaleString()} tokens
                  </span>
                  <Badge variant={r.status === "completed" ? "outline" : "secondary"} className="text-[10px]">
                    {r.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(r.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        MILELE AI is free-first during initial development. {totalTokens.toLocaleString()} tokens used so far.
      </p>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-violet/10 text-brand-violet">
          {icon}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
