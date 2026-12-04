"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import {
  PageHeader,
  StatCard,
  SectionCard,
  StatusBadge,
  EmptyRow,
} from "@/components/admin/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BarChart3,
  Zap,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  MessageSquare,
  Cloud,
} from "lucide-react";
import { toast } from "sonner";

type Stats = {
  users: { total: number; active: number; suspended: number; admins: number };
  ai: {
    totalRequests: number;
    failedRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalConversations: number;
  };
  providerDistribution: { provider: string; requests: number; tokens: number }[];
  providerStatus: { provider: string; status: string; testedAt: string }[];
  recentAudit: { id: string; action: string; success: boolean; actor: string | null; createdAt: string }[];
  generatedAt: string;
};

export default function AdminUsagePage() {
  const [stats, setStats] = React.useState<Stats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    adminApi
      .get<Stats>("/api/v1/admin/usage")
      .then(setStats)
      .catch((e) => toast.error((e as AdminApiError).message))
      .finally(() => setLoading(false));
  }, []);

  const maxReq = Math.max(1, ...(stats?.providerDistribution.map((p) => p.requests) || [1]));
  const maxTok = Math.max(1, ...(stats?.providerDistribution.map((p) => p.tokens) || [1]));

  const fmt = (n: number) => n.toLocaleString();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="Usage Analytics"
        description="Real AI request volume, token consumption, and provider mix from Neon."
        icon={<BarChart3 className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total requests"
          value={loading ? "—" : fmt(stats?.ai.totalRequests ?? 0)}
          icon={<Zap className="h-5 w-5" />}
        />
        <StatCard
          label="Failed requests"
          value={loading ? "—" : fmt(stats?.ai.failedRequests ?? 0)}
          tone="destructive"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <StatCard
          label="Input tokens"
          value={loading ? "—" : fmt(stats?.ai.totalInputTokens ?? 0)}
          icon={<ArrowDownToLine className="h-5 w-5" />}
        />
        <StatCard
          label="Output tokens"
          value={loading ? "—" : fmt(stats?.ai.totalOutputTokens ?? 0)}
          tone="teal"
          icon={<ArrowUpFromLine className="h-5 w-5" />}
        />
        <StatCard
          label="Conversations"
          value={loading ? "—" : fmt(stats?.ai.totalConversations ?? 0)}
          tone="teal"
          icon={<MessageSquare className="h-5 w-5" />}
        />
        <StatCard
          label="Total users"
          value={loading ? "—" : fmt(stats?.users.total ?? 0)}
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <StatCard
          label="Active users"
          value={loading ? "—" : fmt(stats?.users.active ?? 0)}
          tone="teal"
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <StatCard
          label="Administrators"
          value={loading ? "—" : fmt(stats?.users.admins ?? 0)}
          tone="amber"
          icon={<BarChart3 className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Requests by provider"
          description="Relative share of AI requests."
        >
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : !stats?.providerDistribution.length ? (
            <EmptyRow>No usage data yet.</EmptyRow>
          ) : (
            <div className="space-y-3">
              {stats.providerDistribution.map((p) => (
                <div key={p.provider}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium capitalize flex items-center gap-1.5">
                      <Cloud className="h-3.5 w-3.5 text-brand-violet" />
                      {p.provider.replace(/-/g, " ")}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{fmt(p.requests)}</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-violet to-brand-indigo"
                      style={{ width: `${(p.requests / maxReq) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Token consumption"
          description="Total tokens (input + output) per provider."
        >
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : !stats?.providerDistribution.length ? (
            <EmptyRow>No token data yet.</EmptyRow>
          ) : (
            <div className="space-y-3">
              {stats.providerDistribution.map((p) => (
                <div key={p.provider}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium capitalize">{p.provider.replace(/-/g, " ")}</span>
                    <span className="text-muted-foreground tabular-nums">{fmt(p.tokens)}</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-teal to-brand-violet"
                      style={{ width: `${(p.tokens / maxTok) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Provider connection status"
        description="Last test result per provider."
      >
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : !stats?.providerStatus.length ? (
          <EmptyRow>No provider tests recorded.</EmptyRow>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {stats.providerStatus.map((p) => (
              <div
                key={p.provider}
                className="flex items-center justify-between rounded-lg border p-3 text-sm"
              >
                <span className="font-medium capitalize flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-brand-violet" />
                  {p.provider.replace(/-/g, " ")}
                </span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={p.status} />
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(p.testedAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Recent audit events"
        description="Latest administrative actions."
      >
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : !stats?.recentAudit.length ? (
          <EmptyRow>No audit events yet.</EmptyRow>
        ) : (
          <ScrollArea className="h-64">
            <div className="space-y-1">
              {stats.recentAudit.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">
                  <StatusBadge status={a.success ? "active" : "error"} />
                  <span className="font-mono text-xs">{a.action}</span>
                  <span className="text-muted-foreground truncate">{a.actor || "system"}</span>
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </SectionCard>

      <p className="text-center text-xs text-muted-foreground">
        Costs are estimates where pricing data is available. · Generated at{" "}
        {stats ? new Date(stats.generatedAt).toLocaleString() : "—"}
      </p>
    </div>
  );
}
