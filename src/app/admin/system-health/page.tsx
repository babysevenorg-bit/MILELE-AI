"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import { PageHeader, SectionCard, StatusBadge, EmptyRow } from "@/components/admin/ui";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Activity,
  Database,
  Lock,
  Cloud,
  KeyRound,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Health = {
  database: { ok: boolean; latencyMs: number };
  encryption: { configured: boolean };
  providers: { key: string; name: string; available: boolean; reason: string | null }[];
  env: Record<string, boolean>;
  nodeEnv: string;
};

export default function AdminSystemHealthPage() {
  const [health, setHealth] = React.useState<Health | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.get<Health>("/api/v1/admin/health");
      setHealth(data);
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const envEntries = React.useMemo(
    () => (health ? Object.entries(health.env) : []),
    [health]
  );
  const envOkCount = envEntries.filter(([, v]) => v).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="System Health"
        description="Live checks across the database, encryption, environment, and provider adapters."
        icon={<Activity className="h-5 w-5" />}
        action={
          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-accent transition disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </button>
        }
      />

      {loading && !health ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : health ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <HealthCard
              title="Database connectivity"
              icon={<Database className="h-4 w-4" />}
              ok={health.database.ok}
            >
              <div className="text-sm">
                <p className="font-medium tabular-nums">
                  {health.database.ok ? `Reachable · ${health.database.latencyMs}ms` : "Unreachable"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Neon PostgreSQL connection via Prisma.
                </p>
              </div>
            </HealthCard>

            <HealthCard
              title="Encryption"
              icon={<Lock className="h-4 w-4" />}
              ok={health.encryption.configured}
            >
              <div className="text-sm">
                <p className="font-medium">
                  {health.encryption.configured ? "AES-256-GCM ready" : "Not configured"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Provider credentials cannot be encrypted without ADMIN_ENCRYPTION_KEY.
                </p>
              </div>
            </HealthCard>

            <HealthCard
              title="Environment variables"
              icon={<KeyRound className="h-4 w-4" />}
              ok={envOkCount === envEntries.length}
            >
              <div className="text-sm">
                <p className="font-medium tabular-nums">
                  {envOkCount}/{envEntries.length} configured
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Boolean status only — values are never surfaced.
                </p>
              </div>
            </HealthCard>
          </div>

          {!health.encryption.configured && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-600 dark:text-amber-400">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>
                  Encryption is not configured. Credentials cannot be safely stored and the
                  MFA enrollment flow will fail. Set <code className="font-mono">ADMIN_ENCRYPTION_KEY</code>{" "}
                  before continuing.
                </p>
              </div>
            </div>
          )}

          <SectionCard
            title="Environment variables"
            description="Boolean presence only. Values are never returned by the API."
          >
            <div className="grid gap-2 sm:grid-cols-2">
              {envEntries.map(([key, ok]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                >
                  <span className="font-mono text-xs">{key}</span>
                  {ok ? (
                    <span className="flex items-center gap-1 text-brand-teal">
                      <CheckCircle2 className="h-3.5 w-3.5" /> set
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-destructive">
                      <XCircle className="h-3.5 w-3.5" /> missing
                    </span>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Provider adapters"
            description="Static availability of each provider adapter at runtime."
          >
            {!health.providers.length ? (
              <EmptyRow>No providers registered.</EmptyRow>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {health.providers.map((p) => (
                  <div
                    key={p.key}
                    className="flex items-start justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Cloud className="h-4 w-4 text-brand-violet shrink-0" />
                        <span className="font-medium truncate">{p.name}</span>
                        <Badge variant="outline" className="text-[10px] font-mono">{p.key}</Badge>
                      </div>
                      {p.reason && (
                        <p className="text-[11px] text-muted-foreground mt-1">{p.reason}</p>
                      )}
                    </div>
                    <StatusBadge status={p.available ? "enabled" : "error"} />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <p className="text-xs text-muted-foreground">
            Node environment: <span className="font-mono">{health.nodeEnv}</span>
          </p>
        </>
      ) : (
        <EmptyRow>Could not load health data.</EmptyRow>
      )}
    </div>
  );
}

function HealthCard({
  title,
  icon,
  ok,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  ok: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("overflow-hidden", !ok && "border-destructive/40")}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-violet/10 text-brand-violet">
              {icon}
            </span>
            <span className="text-sm font-medium">{title}</span>
          </div>
          {ok ? (
            <CheckCircle2 className="h-4 w-4 text-brand-teal" />
          ) : (
            <XCircle className="h-4 w-4 text-destructive" />
          )}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}
