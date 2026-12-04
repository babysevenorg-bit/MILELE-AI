"use client";

import * as React from "react";
import { adminApi } from "@/lib/admin-client";
import { PageHeader, StatCard, SectionCard, StatusBadge, EmptyRow } from "@/components/admin/ui";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LayoutDashboard, Users, Zap, Cpu, Cloud, AlertTriangle, Activity } from "lucide-react";

type Stats = {
  users: { total: number; active: number; suspended: number; admins: number };
  ai: { totalRequests: number; failedRequests: number; totalInputTokens: number; totalOutputTokens: number; totalConversations: number };
  providerDistribution: { provider: string; requests: number; tokens: number }[];
  providerStatus: { provider: string; status: string; testedAt: string }[];
  recentAudit: { id: string; action: string; success: boolean; actor: string | null; createdAt: string }[];
  generatedAt: string;
};

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState<Stats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    adminApi
      .get<Stats>("/api/v1/admin/usage")
      .then(setStats)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const maxTokens = Math.max(1, ...(stats?.providerDistribution.map((p) => p.tokens) || [1]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Real platform metrics, backed by Neon PostgreSQL."
        icon={<LayoutDashboard className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total users" value={loading ? "—" : stats?.users.total ?? 0} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Active users" value={loading ? "—" : stats?.users.active ?? 0} tone="teal" icon={<Users className="h-5 w-5" />} />
        <StatCard label="Suspended" value={loading ? "—" : stats?.users.suspended ?? 0} tone="destructive" icon={<AlertTriangle className="h-5 w-5" />} />
        <StatCard label="Administrators" value={loading ? "—" : stats?.users.admins ?? 0} tone="amber" icon={<Cpu className="h-5 w-5" />} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="AI requests" value={loading ? "—" : stats?.ai.totalRequests ?? 0} icon={<Zap className="h-5 w-5" />} />
        <StatCard label="Failed requests" value={loading ? "—" : stats?.ai.failedRequests ?? 0} tone="destructive" icon={<AlertTriangle className="h-5 w-5" />} />
        <StatCard label="Input tokens" value={loading ? "—" : (stats?.ai.totalInputTokens ?? 0).toLocaleString()} icon={<Activity className="h-5 w-5" />} />
        <StatCard label="Output tokens" value={loading ? "—" : (stats?.ai.totalOutputTokens ?? 0).toLocaleString()} tone="teal" icon={<Activity className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Provider distribution"
          description="Requests + token usage per cloud provider"
        >
          {!stats?.providerDistribution.length ? (
            <EmptyRow>No usage data yet.</EmptyRow>
          ) : (
            <div className="space-y-3">
              {stats.providerDistribution.map((p) => (
                <div key={p.provider}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium capitalize">{p.provider.replace(/-/g, " ")}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {p.requests} reqs · {p.tokens.toLocaleString()} tokens
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-violet to-brand-indigo"
                      style={{ width: `${(p.tokens / maxTokens) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Provider connection status"
          description="Last test result per provider"
        >
          {!stats?.providerStatus.length ? (
            <EmptyRow>No provider tests recorded.</EmptyRow>
          ) : (
            <div className="space-y-2">
              {stats.providerStatus.map((p) => (
                <div key={p.provider} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <span className="font-medium capitalize flex items-center gap-2">
                    <Cloud className="h-4 w-4 text-brand-violet" />
                    {p.provider.replace(/-/g, " ")}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.status} />
                    <span className="text-xs text-muted-foreground">
                      {new Date(p.testedAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Recent administrative actions"
        description="Latest audit events"
      >
        {!stats?.recentAudit.length ? (
          <EmptyRow>No administrative actions yet.</EmptyRow>
        ) : (
          <ScrollArea className="h-64">
            <div className="space-y-1">
              {stats.recentAudit.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">
                  <StatusBadge status={a.success ? "active" : "error"} />
                  <span className="font-medium font-mono text-xs">{a.action}</span>
                  <span className="text-muted-foreground">{a.actor || "system"}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </SectionCard>

      <p className="text-center text-xs text-muted-foreground">
        Metrics generated at {stats ? new Date(stats.generatedAt).toLocaleString() : "—"} · Costs shown are estimates where pricing data is available.
      </p>
    </div>
  );
}
