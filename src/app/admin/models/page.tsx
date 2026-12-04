"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/admin/ui";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Boxes, Star, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Model = {
  id: string;
  providerKey: string;
  modelKey: string;
  displayName: string;
  description: string | null;
  enabled: boolean;
  isDefault: boolean;
  capabilities: string[];
  contextWindow: number | null;
  sortPriority: number;
  pricing: Record<string, unknown> | null;
  testedAt: string | null;
  testStatus: string;
  availability: string;
  inCatalog: boolean;
};

export default function AdminModelsPage() {
  const [models, setModels] = React.useState<Model[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.get<Model[]>("/api/v1/admin/models");
      setModels(data);
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function toggleEnabled(m: Model, enabled: boolean) {
    setModels((prev) => prev.map((x) => (x.modelKey === m.modelKey ? { ...x, enabled } : x)));
    try {
      await adminApi.patch(`/api/v1/admin/models/${m.modelKey}`, { providerKey: m.providerKey, enabled });
      toast.success(`${m.displayName} ${enabled ? "enabled" : "disabled"}.`);
    } catch (e) {
      setModels((prev) => prev.map((x) => (x.modelKey === m.modelKey ? { ...x, enabled: !enabled } : x)));
      toast.error((e as AdminApiError).message);
    }
  }

  async function setDefault(m: Model) {
    try {
      await adminApi.patch(`/api/v1/admin/models/${m.modelKey}`, {
        providerKey: m.providerKey,
        isDefault: true,
      });
      toast.success(`${m.displayName} is now the default model.`);
      load();
    } catch (e) {
      toast.error((e as AdminApiError).message);
    }
  }

  const grouped = React.useMemo(() => {
    const map = new Map<string, Model[]>();
    for (const m of models) {
      const arr = map.get(m.providerKey) || [];
      arr.push(m);
      map.set(m.providerKey, arr);
    }
    for (const arr of map.values()) arr.sort((a, b) => a.sortPriority - b.sortPriority);
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [models]);

  const enabledCount = models.filter((m) => m.enabled).length;
  const passCount = models.filter((m) => m.testStatus === "pass").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="Cloud Model Management"
        description="Enable individual models, mark defaults, and verify live connectivity."
        icon={<Boxes className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryTile label="Catalog models" value={models.length} tone="violet" />
        <SummaryTile label="Enabled" value={enabledCount} tone="teal" />
        <SummaryTile label="Verified" value={passCount} tone="teal" />
        <SummaryTile label="Unverified" value={models.length - passCount} tone="amber" />
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-600 dark:text-amber-400">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <p>
            Models must pass a connection test before being advertised as working to users.
            Unverified models will not be exposed to end users regardless of the enabled state.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : models.length === 0 ? (
        <EmptyRow>No models in catalog.</EmptyRow>
      ) : (
        <div className="space-y-6">
          {grouped.map(([providerKey, list]) => (
            <section key={providerKey} className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  {providerKey.replace(/-/g, " ")}
                </h2>
                <Badge variant="outline" className="text-[10px] font-mono">{providerKey}</Badge>
                <span className="text-xs text-muted-foreground">{list.length} model(s)</span>
              </div>
              <div className="space-y-2">
                {list.map((m) => (
                  <ModelRow
                    key={m.modelKey}
                    model={m}
                    onToggle={(enabled) => toggleEnabled(m, enabled)}
                    onSetDefault={() => setDefault(m)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "violet" | "teal" | "amber";
}) {
  const toneClass =
    tone === "teal"
      ? "text-brand-teal"
      : tone === "amber"
      ? "text-amber-500"
      : "text-brand-violet";
  return (
    <Card>
      <CardContent className="p-3">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className={cn("text-2xl font-semibold tabular-nums", toneClass)}>{value}</p>
      </CardContent>
    </Card>
  );
}

function ModelRow({
  model: m,
  onToggle,
  onSetDefault,
}: {
  model: Model;
  onToggle: (enabled: boolean) => void;
  onSetDefault: () => void;
}) {
  const unverified = m.testStatus !== "pass";
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{m.displayName}</span>
              <Badge variant="outline" className="font-mono text-[10px]">{m.modelKey}</Badge>
              {m.isDefault && (
                <Badge className="bg-brand-violet/15 text-brand-violet text-[10px]">
                  <Star className="h-3 w-3 mr-0.5" /> Default
                </Badge>
              )}
              <StatusBadge status={m.testStatus} />
              {m.enabled && <StatusBadge status="enabled" />}
            </div>
            {m.description && (
              <p className="text-xs text-muted-foreground line-clamp-2">{m.description}</p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {m.capabilities.map((c) => (
                <Badge key={c} variant="secondary" className="text-[10px] font-mono">
                  {c}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              {m.contextWindow != null && (
                <span>Context: <span className="font-medium text-foreground">{m.contextWindow.toLocaleString()}</span></span>
              )}
              <span>Priority: <span className="font-medium text-foreground">{m.sortPriority}</span></span>
              <span className="capitalize">Availability: <span className="font-medium text-foreground">{m.availability}</span></span>
            </div>
            {unverified && (
              <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3 w-3" />
                This model is not verified. Run a connection test from the API Testing page.
              </div>
            )}
            {m.testStatus === "pass" && (
              <div className="flex items-center gap-1.5 text-[11px] text-brand-teal">
                <CheckCircle2 className="h-3 w-3" />
                Verified{m.testedAt ? ` · ${new Date(m.testedAt).toLocaleDateString()}` : ""}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Switch checked={m.enabled} onCheckedChange={onToggle} aria-label="Toggle enabled" />
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {m.enabled ? "Enabled" : "Disabled"}
              </span>
            </div>
            {!m.isDefault && (
              <Button variant="ghost" size="sm" onClick={onSetDefault} title="Set as default model">
                <Star className="h-3.5 w-3.5" /> Default
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
