import * as React from "react";
import { Bot, Boxes, Cloud, Cpu, Route, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

type Provider = {
  name: string;
  description: string;
  icon: React.ReactNode;
  status:
    | "available"
    | "active-when-key"
    | "coming-soon";
  badgeLabel: string;
  tone: "violet" | "teal" | "muted";
  featured?: boolean;
};

const PROVIDERS: Provider[] = [
  {
    name: "MILELE Cloud",
    description:
      "Our default cloud intelligence provider. Streaming chat, conversation history, and a curated default model — no configuration required.",
    icon: <Cloud className="h-5 w-5" />,
    status: "available",
    badgeLabel: "Available now",
    tone: "violet",
    featured: true,
  },
  {
    name: "NVIDIA AI",
    description:
      "Route to NVIDIA-hosted foundation models for specialized workloads. Bring your own credentials.",
    icon: <Cpu className="h-5 w-5" />,
    status: "active-when-key",
    badgeLabel: "Active when NVIDIA_API_KEY set",
    tone: "muted",
  },
  {
    name: "OpenRouter",
    description:
      "Aggregate access to dozens of models through a single OpenRouter endpoint. Bring your own key.",
    icon: <Route className="h-5 w-5" />,
    status: "active-when-key",
    badgeLabel: "Active when OPENROUTER_API_KEY set",
    tone: "muted",
  },
  {
    name: "OpenAI",
    description:
      "Direct access to OpenAI models. First-class integration is on the roadmap.",
    icon: <Bot className="h-5 w-5" />,
    status: "coming-soon",
    badgeLabel: "Coming soon",
    tone: "muted",
  },
  {
    name: "Google Gemini",
    description:
      "Tap Google's Gemini model family for multimodal and long-context tasks.",
    icon: <Sparkles className="h-5 w-5" />,
    status: "coming-soon",
    badgeLabel: "Coming soon",
    tone: "muted",
  },
  {
    name: "Model discovery",
    description:
      "Browse available models per provider, see capabilities, and pick the right one for each conversation.",
    icon: <Boxes className="h-5 w-5" />,
    status: "available",
    badgeLabel: "Built in",
    tone: "teal",
  },
];

const TONE_STYLES: Record<
  Provider["tone"],
  { iconWrap: string; border: string }
> = {
  violet: {
    iconWrap: "bg-brand-violet/10 text-brand-violet",
    border: "hover:border-brand-violet/40",
  },
  teal: {
    iconWrap: "bg-brand-teal/10 text-brand-teal",
    border: "hover:border-brand-teal/40",
  },
  muted: {
    iconWrap: "bg-muted text-muted-foreground",
    border: "hover:border-brand-violet/40",
  },
};

const STATUS_BADGE_STYLES: Record<
  Provider["status"],
  { className: string }
> = {
  available: {
    className:
      "border-brand-violet/30 bg-brand-violet/10 text-brand-violet",
  },
  "active-when-key": {
    className:
      "border-border bg-secondary text-secondary-foreground",
  },
  "coming-soon": {
    className:
      "border-dashed border-border bg-transparent text-muted-foreground",
  },
};

export function Providers() {
  return (
    <section
      id="features"
      className="scroll-mt-24 border-y border-border/60 bg-muted/20 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Provider ecosystem"
          title="A modular provider ecosystem"
          description="MILELE AI is provider-agnostic by design. Route conversations to MILELE Cloud, NVIDIA AI, OpenRouter, or upcoming providers — each with clear availability so you always know what's live."
        />

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PROVIDERS.map((p) => {
            const tone = TONE_STYLES[p.tone];
            const status = STATUS_BADGE_STYLES[p.status];
            return (
              <article
                key={p.name}
                className={cn(
                  "group relative flex flex-col rounded-xl border bg-card p-6 transition hover:shadow-lg",
                  tone.border,
                  p.featured &&
                    "border-brand-violet/40 bg-brand-violet/[0.04]"
                )}
              >
                {p.featured ? (
                  <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-gradient-to-br from-brand-violet to-brand-indigo px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-white">
                    Default
                  </span>
                ) : null}

                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid h-11 w-11 place-items-center rounded-lg",
                      tone.iconWrap
                    )}
                  >
                    {p.icon}
                  </span>
                  <h3 className="text-base font-semibold text-foreground">
                    {p.name}
                  </h3>
                </div>

                <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {p.description}
                </p>

                <div className="mt-5">
                  <Badge
                    variant="outline"
                    className={cn("text-[0.7rem]", status.className)}
                  >
                    {p.badgeLabel}
                  </Badge>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Availability reflects the current deployment. Provider keys are
          managed securely and never exposed to the client.
        </p>
      </div>
    </section>
  );
}
