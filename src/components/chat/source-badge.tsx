"use client";

import * as React from "react";
import { Cloud, Cpu, Info, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Props = {
  provider: string | null;
  model: string | null;
  executionSource: string | null;
  variant?: "compact" | "full";
  className?: string;
};

const PROVIDER_LABELS: Record<string, string> = {
  "milele-cloud": "MILELE Cloud",
  nvidia: "NVIDIA AI",
  openrouter: "OpenRouter",
};

const MODEL_LABELS: Record<string, string> = {
  "milele-flash": "MILELE Flash",
  "milele-pro": "MILELE Pro",
};

export function labelForProvider(key?: string | null) {
  if (!key) return "Cloud AI";
  return PROVIDER_LABELS[key] || key;
}
export function labelForModel(key?: string | null) {
  if (!key) return "Model";
  return MODEL_LABELS[key] || key;
}

export function SourceBadge({ provider, model, executionSource, variant = "compact", className }: Props) {
  const isCloud = executionSource !== "on-device";
  const providerLabel = labelForProvider(provider);
  const modelLabel = labelForModel(model);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium",
        isCloud
          ? "border-brand-violet/30 bg-brand-violet/10 text-brand-violet"
          : "border-brand-teal/30 bg-brand-teal/10 text-brand-teal",
        className
      )}
    >
      {isCloud ? <Cloud className="h-3 w-3" /> : <Cpu className="h-3 w-3" />}
      <span className="uppercase tracking-wide">{isCloud ? "Cloud AI" : "On-Device AI"}</span>
      <span className="text-muted-foreground/70">·</span>
      <span className="font-semibold">{providerLabel}</span>
      {variant === "full" && (
        <>
          <span className="text-muted-foreground/70">·</span>
          <span>{modelLabel}</span>
        </>
      )}
      <InfoDialog
        isCloud={isCloud}
        providerLabel={providerLabel}
        modelLabel={modelLabel}
      />
    </div>
  );
}

function InfoDialog({
  isCloud,
  providerLabel,
  modelLabel,
}: {
  isCloud: boolean;
  providerLabel: string;
  modelLabel: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="ml-0.5 text-current/70 hover:text-current"
          aria-label="How was this processed?"
        >
          <Info className="h-3 w-3" />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isCloud ? <Zap className="h-4 w-4 text-brand-violet" /> : <Cpu className="h-4 w-4 text-brand-teal" />}
            How this response was processed
          </DialogTitle>
          <DialogDescription>
            MILELE AI is transparent about where your intelligence runs.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="rounded-lg border p-3">
            <div className="flex items-center gap-2 font-medium">
              {isCloud ? <Cloud className="h-4 w-4 text-brand-violet" /> : <Cpu className="h-4 w-4 text-brand-teal" />}
              {isCloud ? "Cloud AI" : "On-Device AI"}
            </div>
            <p className="mt-1 text-muted-foreground">
              {isCloud ? (
                <>
                  Processed through an online AI provider. Provider:{" "}
                  <span className="font-medium text-foreground">{providerLabel}</span>. Model:{" "}
                  <span className="font-medium text-foreground">{modelLabel}</span>. Your prompt was
                  sent securely from the MILELE AI server and the result streamed back to you.
                </>
              ) : (
                <>
                  Processed entirely on your device. No prompt left your hardware. Model:{" "}
                  <span className="font-medium text-foreground">{modelLabel}</span>. Available via
                  MILELE mobile with downloaded models.
                </>
              )}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Cloud responses require an internet connection. On-device responses work offline and
            keep your data local. The badge on each message always reflects the real execution
            source — never a marketing label.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
