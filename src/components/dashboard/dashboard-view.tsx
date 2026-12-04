"use client";

import * as React from "react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import type { ConversationDto, ModelDto, UsageDto } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  MessageSquare,
  Plus,
  Sparkles,
  Cloud,
  Zap,
  Cpu,
  Clock,
  TrendingUp,
  Boxes,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const SUGGESTED_PROMPTS = [
  "Explain a complex topic simply",
  "Draft a professional email",
  "Help me debug some code",
  "Brainstorm product ideas",
  "Summarize a long document",
  "Plan my week",
];

export function DashboardView() {
  const { user, setActiveConversation, setSection } = useAppStore();
  const [conversations, setConversations] = React.useState<ConversationDto[]>([]);
  const [models, setModels] = React.useState<ModelDto[]>([]);
  const [usage, setUsage] = React.useState<UsageDto | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [convs, mdls, usg] = await Promise.all([
          api.get<ConversationDto[]>("/api/v1/conversations").catch(() => []),
          api.get<ModelDto[]>("/api/v1/ai/models").catch(() => []),
          api.get<UsageDto>("/api/v1/usage").catch(() => null),
        ]);
        if (!active) return;
        setConversations(convs);
        setModels(mdls);
        setUsage(usg);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const initials = (user?.name || user?.email || "U")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const availableCloudModels = models.filter(
    (m) => m.availability === "cloud" && m.providerAvailable && m.platformSupport.web
  );

  async function startNewChat(prompt?: string) {
    try {
      const conv = await api.post<ConversationDto>("/api/v1/conversations", {
        title: prompt?.slice(0, 60) || "New conversation",
      });
      setActiveConversation(conv.id);
      // The chat view reads activeConversationId; optional initial prompt handled there.
      if (prompt) {
        // stash initial prompt so chat view picks it up
        sessionStorage.setItem(`milele:initial-prompt:${conv.id}`, prompt);
      }
    } catch {
      /* toast handled in chat */
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6 milele-scroll">
      {/* Welcome */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-brand-violet/15 text-brand-violet font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm text-muted-foreground">
              {(() => {
                const h = new Date().getHours();
                return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
              })()}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">
              Welcome back, {user?.name?.split(" ")[0] || "there"}.
            </h1>
          </div>
        </div>
        <Button
          onClick={() => startNewChat()}
          className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
        >
          <Plus className="h-4 w-4" /> New chat
        </Button>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<MessageSquare className="h-5 w-5 text-brand-violet" />}
          label="Conversations"
          value={loading ? "—" : String(conversations.length)}
        />
        <StatCard
          icon={<Boxes className="h-5 w-5 text-brand-violet" />}
          label="Cloud models"
          value={loading ? "—" : String(availableCloudModels.length)}
        />
        <StatCard
          icon={<Zap className="h-5 w-5 text-brand-violet" />}
          label="AI requests"
          value={loading ? "—" : String(usage?.totalRequests ?? 0)}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5 text-brand-violet" />}
          label="Tokens used"
          value={
            loading
              ? "—"
              : ((usage?.totalInputTokens ?? 0) + (usage?.totalOutputTokens ?? 0)).toLocaleString()
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: chat shortcut + suggested prompts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Chat shortcut hero */}
          <Card className="relative overflow-hidden border-brand-violet/20">
            <div className="absolute inset-0 milele-aurora opacity-40 pointer-events-none" />
            <CardContent className="relative p-6">
              <div className="flex items-center gap-2 text-brand-violet">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-medium">Start something</span>
              </div>
              <h2 className="mt-2 text-xl font-semibold">
                What can I help you with today?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pick a prompt or start fresh. Cloud AI, streaming, markdown & code — ready when you are.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => startNewChat(p)}
                    className="rounded-full border bg-background/60 px-3 py-1.5 text-sm transition hover:border-brand-violet/40 hover:bg-brand-violet/5"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent conversations */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recent conversations</CardTitle>
                <CardDescription>Continue where you left off</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSection("chat")}>
                See all <ArrowRight className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {loading ? (
                <SkeletonRows />
              ) : conversations.length === 0 ? (
                <EmptyState
                  icon={<MessageSquare className="h-8 w-8" />}
                  title="No conversations yet"
                  desc="Start your first chat to see it here."
                  action={
                    <Button size="sm" onClick={() => startNewChat()} className="mt-2">
                      <Plus className="h-4 w-4" /> New chat
                    </Button>
                  }
                />
              ) : (
                conversations.slice(0, 5).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveConversation(c.id)}
                    className="flex w-full items-center gap-3 rounded-lg border bg-card px-3 py-3 text-left transition hover:border-brand-violet/40 hover:bg-accent/40"
                  >
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-violet/10 text-brand-violet">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.lastMessagePreview || "No messages yet"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(c.updatedAt), { addSuffix: true })}
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: cloud models + discover */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-brand-violet" /> Cloud models
              </CardTitle>
              <CardDescription>Available to chat with now</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {loading ? (
                <SkeletonRows rows={3} />
              ) : (
                availableCloudModels.slice(0, 5).map((m) => (
                  <div
                    key={m.key}
                    className="rounded-lg border p-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{m.name}</p>
                      <Badge variant="secondary" className="text-[10px]">
                        {m.providerName}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {m.description}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {m.capabilities.slice(0, 3).map((c) => (
                        <span
                          key={c}
                          className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => setSection("models")}
              >
                Explore all models <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-brand-teal" /> Discover
              </CardTitle>
              <CardDescription>On-device AI via MILELE mobile</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Downloadable models & offline conversations are coming to the MILELE
                mobile app. Your account, conversations and preferences will sync
                across web and mobile — one identity, every device.
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                <Badge variant="outline" className="text-brand-teal border-brand-teal/30">
                  In development
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-violet/10">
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

function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-lg border p-3">
          <div className="h-9 w-9 rounded-lg bg-muted animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/2 rounded bg-muted animate-pulse" />
            <div className="h-2.5 w-3/4 rounded bg-muted animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </div>
      <p className="mt-3 font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{desc}</p>
      {action}
    </div>
  );
}
