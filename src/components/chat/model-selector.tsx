"use client";

import * as React from "react";
import { api } from "@/lib/api-client";
import type { ProviderDto, ModelDto } from "@/types";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Cloud, Cpu } from "lucide-react";

export function ModelSelector({
  provider,
  model,
  onChange,
  className,
}: {
  provider: string;
  model: string;
  onChange: (provider: string, model: string) => void;
  className?: string;
}) {
  const [providers, setProviders] = React.useState<ProviderDto[]>([]);
  const [models, setModels] = React.useState<ModelDto[]>([]);

  React.useEffect(() => {
    (async () => {
      const [p, m] = await Promise.all([
        api.get<ProviderDto[]>("/api/v1/ai/providers").catch(() => []),
        api.get<ModelDto[]>("/api/v1/ai/models").catch(() => []),
      ]);
      setProviders(p);
      setModels(m);
    })();
  }, []);

  const availableProviders = providers.filter((p) => p.available);
  const activeModel = models.find((m) => m.providerKey === provider && m.key === model);

  return (
    <div className={"flex items-center gap-2 " + (className || "")}>
      <Select
        value={`${provider}::${model}`}
        onValueChange={(v) => {
          const [p, m] = v.split("::");
          onChange(p, m);
        }}
      >
        <SelectTrigger className="h-9 max-w-[60vw] sm:max-w-none gap-2 text-sm" size="sm">
          <div className="flex items-center gap-2">
            {activeModel?.availability === "cloud" ? (
              <Cloud className="h-3.5 w-3.5 text-brand-violet" />
            ) : (
              <Cpu className="h-3.5 w-3.5 text-brand-teal" />
            )}
            <SelectValue placeholder="Select model" />
          </div>
        </SelectTrigger>
        <SelectContent align="start" className="w-72">
          {availableProviders.map((p) => {
            const pmodels = models.filter((m) => m.providerKey === p.key && m.platformSupport.web);
            if (pmodels.length === 0) return null;
            return (
              <SelectGroup key={p.key}>
                <SelectLabel className="text-xs text-muted-foreground">
                  {p.name}
                </SelectLabel>
                {pmodels.map((m) => (
                  <SelectItem
                    key={`${p.key}::${m.key}`}
                    value={`${p.key}::${m.key}`}
                    textValue={m.name}
                    className="py-2"
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{m.name}</span>
                      <span className="text-xs text-muted-foreground line-clamp-1">
                        {m.description}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectGroup>
            );
          })}
        </SelectContent>
      </Select>
      {activeModel?.freeTier && (
        <Badge variant="outline" className="text-brand-teal border-brand-teal/30 text-[10px]">
          Free tier
        </Badge>
      )}
    </div>
  );
}
