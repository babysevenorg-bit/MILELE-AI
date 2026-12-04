"use client";

import * as React from "react";
import { api } from "@/lib/api-client";
import type { ModelDto, ProviderDto } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/stores/app-store";
import {
  Boxes,
  Cloud,
  Cpu,
  Search,
  Sparkles,
  Check,
  Eye,
  Brain,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const FILTERS = [
  { value: "all", label: "All models" },
  { value: "cloud", label: "Cloud" },
  { value: "downloadable", label: "Downloadable" },
];

export function ModelsView() {
  const { user, refreshUser, setActiveConversation } = useAppStore();
  const [models, setModels] = React.useState<ModelDto[]>([]);
  const [providers, setProviders] = React.useState<ProviderDto[]>([]);
  const [q, setQ] = React.useState("");
  const [filter, setFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      setLoading(true);
      const [m, p] = await Promise.all([
        api.get<ModelDto[]>("/api/v1/ai/models").catch(() => []),
        api.get<ProviderDto[]>("/api/v1/ai/providers").catch(() => []),
      ]);
      setModels(m);
      setProviders(p);
      setLoading(false);
    })();
  }, []);

  const filtered = React.useMemo(() => {
    const lq = q.toLowerCase();
    return models.filter((m) => {
      if (filter === "cloud" && m.availability !== "cloud" && m.availability !== "both") return false;
      if (filter === "downloadable" && m.availability !== "downloadable" && m.availability !== "both") return false;
      if (!lq) return true;
      return (
        m.name.toLowerCase().includes(lq) ||
        m.providerName.toLowerCase().includes(lq) ||
        m.useCases.some((u) => u.toLowerCase().includes(lq)) ||
        m.capabilities.some((c) => c.toLowerCase().includes(lq))
      );
    });
  }, [models, q, filter]);

  const defaultProvider = user?.preferences?.defaultProvider;
  const defaultModel = user?.preferences?.defaultModel;

  async function setDefault(providerKey: string, modelKey: string) {
    try {
      await api.patch("/api/v1/preferences", {
        defaultProvider: providerKey,
        defaultModel: modelKey,
      });
      await refreshUser();
      toast.success("Default model updated.");
    } catch {
      toast.error("Could not update default model.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Boxes className="h-6 w-6 text-brand-violet" /> Model discovery
        </h1>
        <p className="text-muted-foreground">
          Explore available cloud AI models and their capabilities. Downloadable on-device
          models will be marked as such — only when verified for your platform.
        </p>
      </div>

      {/* Provider status */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {providers.map((p) => (
          <Card key={p.key} className={cn("p-4", p.available && "border-brand-violet/20")}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className={cn("h-4 w-4", p.available ? "text-brand-violet" : "text-muted-foreground")} />
                <span className="text-sm font-medium">{p.name}</span>
              </div>
              <Badge variant={p.available ? "default" : "outline"} className={cn("text-[10px]", p.available && "bg-brand-violet/15 text-brand-violet")}>
                {p.available ? "Available" : "Not configured"}
              </Badge>
            </div>
            {p.reason && (
              <p className="mt-1 text-xs text-muted-foreground">{p.reason}</p>
            )}
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search models, providers, capabilities..."
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-56 rounded-xl border bg-card animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          No models match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const isDefault =
              defaultProvider === m.providerKey && defaultModel === m.key;
            const isDownloadable = m.availability === "downloadable" || m.availability === "both";
            const webSupported = m.platformSupport.web;
            return (
              <Card key={`${m.providerKey}::${m.key}`} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="flex items-center gap-2 text-base">
                        {isDownloadable ? (
                          <Cpu className="h-4 w-4 text-brand-teal shrink-0" />
                        ) : (
                          <Cloud className="h-4 w-4 text-brand-violet shrink-0" />
                        )}
                        <span className="truncate">{m.name}</span>
                      </CardTitle>
                      <CardDescription className="mt-1">{m.providerName}</CardDescription>
                    </div>
                    {m.freeTier && (
                      <Badge variant="outline" className="text-brand-teal border-brand-teal/30 text-[10px] shrink-0">
                        Free tier
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col gap-3">
                  <p className="text-sm text-muted-foreground line-clamp-3">{m.description}</p>

                  <div className="flex flex-wrap gap-1">
                    {m.capabilities.map((c) => (
                      <span key={c} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {c}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {m.contextWindow && (
                      <Meta icon={<Brain className="h-3 w-3" />} label="Context" value={`${(m.contextWindow / 1000).toFixed(0)}k`} />
                    )}
                    <Meta
                      icon={<Cpu className="h-3 w-3" />}
                      label="Runs on"
                      value={webSupported ? "Web + Mobile" : "Mobile"}
                    />
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-2">
                    {m.availability === "cloud" && m.providerAvailable && webSupported ? (
                      <Button
                        size="sm"
                        variant={isDefault ? "secondary" : "default"}
                        className={cn(!isDefault && "bg-gradient-to-br from-brand-violet to-brand-indigo text-white")}
                        onClick={() => setDefault(m.providerKey, m.key)}
                      >
                        {isDefault ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Default
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" /> Set default
                          </>
                        )}
                      </Button>
                    ) : (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground">
                        {isDownloadable ? "Mobile only · In development" : "Unavailable"}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
        <p className="flex items-center gap-2 font-medium text-foreground">
          <Eye className="h-4 w-4 text-brand-violet" /> Honest model availability
        </p>
        <p className="mt-1">
          Cloud models work in your browser now. Models marked "Mobile only" run on-device
          through the MILELE mobile app once downloaded — we never label a model as local
          unless its compatibility is verified for your platform.
        </p>
      </div>
    </div>
  );
}

function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-muted-foreground">{icon}</span>
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
