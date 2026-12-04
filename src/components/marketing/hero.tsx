"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Plus,
  Send,
  Sparkles,
  SquarePen,
  Zap,
  Cloud,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAppStore } from "@/stores/app-store";
import { scrollToSection } from "./scroll-utils";
import { cn } from "@/lib/utils";

const SIDEBAR_CONVERSATIONS = [
  { id: "c1", title: "Trip itinerary — Zanzibar", active: true },
  { id: "c2", title: "Refactor streaming SSE" },
  { id: "c3", title: "Brand voice draft" },
  { id: "c4", title: "Swahili learning plan" },
];

export function Hero() {
  const setView = useAppStore((s) => s.setView);

  return (
    <section
      id="top"
      className="relative isolate overflow-hidden"
    >
      {/* Aurora + grid background, masked to fade out toward the bottom */}
      <div
        aria-hidden="true"
        className="milele-aurora absolute inset-0 -z-10"
      />
      <div
        aria-hidden="true"
        className="milele-grid-bg milele-radial-fade absolute inset-0 -z-10 opacity-70"
      />
      {/* Top scrim so the transparent nav stays legible */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-24 bg-gradient-to-b from-background/60 to-transparent"
      />

      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 pb-20 pt-28 sm:px-6 md:pb-28 md:pt-36">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex w-full max-w-3xl flex-col items-center text-center"
        >
          <Badge
            variant="outline"
            className="mb-6 gap-1.5 border-brand-violet/40 bg-brand-violet/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.16em] text-brand-violet"
          >
            <Sparkles className="h-3.5 w-3.5" />
            MILELE AI · Cloud + Mobile
          </Badge>

          <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Your intelligence.
            <br />
            <span className="milele-gradient-text">Everywhere.</span>
          </h1>

          <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Experience a smarter way to work, create and explore with AI.
            Powerful cloud intelligence today, with offline AI capabilities
            through MILELE mobile.
          </p>

          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              onClick={() => setView("signup")}
              className="w-full bg-gradient-to-br from-brand-violet to-brand-indigo text-white shadow-md transition-opacity hover:opacity-90 sm:w-auto"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => scrollToSection("features")}
              className="w-full sm:w-auto"
            >
              Explore Features
            </Button>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Free-first · No ads in initial release · Cloud-first, mobile-native ready
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.15 }}
          className="mt-14 w-full max-w-5xl"
        >
          <ProductPreview />
        </motion.div>
      </div>
    </section>
  );
}

function ProductPreview() {
  return (
    <div className="milele-glow-strong overflow-hidden rounded-2xl border bg-card/95 backdrop-blur-xl">
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-border/70 bg-background/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-brand-violet/70" />
          <span className="h-3 w-3 rounded-full bg-brand-indigo/60" />
          <span className="h-3 w-3 rounded-full bg-brand-teal/60" />
        </div>
        <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
          <Cloud className="h-3.5 w-3.5 text-brand-violet" />
          milele.ai / workspace
        </div>
        <div className="text-xs text-muted-foreground">v1.0</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr]">
        {/* Sidebar */}
        <aside className="hidden flex-col gap-3 border-r border-border/70 bg-muted/30 p-3 sm:flex">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Conversations
            </span>
            <button
              type="button"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="New chat"
            >
              <SquarePen className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-md border border-border/70 bg-background/60 px-2.5 py-2 text-xs font-medium text-foreground/80 transition-colors hover:border-brand-violet/40 hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            New chat
          </button>
          <ul className="flex flex-col gap-1">
            {SIDEBAR_CONVERSATIONS.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors",
                    c.active
                      ? "bg-brand-violet/10 text-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  <span className="truncate">{c.title}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-auto rounded-lg border border-dashed border-brand-teal/30 bg-brand-teal/5 p-2.5">
            <p className="text-[0.7rem] font-medium text-brand-teal">
              MILELE Mobile
            </p>
            <p className="mt-0.5 text-[0.65rem] leading-snug text-muted-foreground">
              On-device models + offline conversations. In development.
            </p>
          </div>
        </aside>

        {/* Main chat area */}
        <div className="flex min-h-[340px] flex-col">
          <div className="milele-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {/* User message */}
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-br-md bg-brand-violet/10 px-3.5 py-2.5 text-sm text-foreground">
                Draft a 3-day Zanzibar itinerary that balances culture,
                beaches, and great local food.
              </div>
            </div>

            {/* Assistant message */}
            <div className="flex justify-start">
              <div className="max-w-[88%] space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-violet/30 bg-brand-violet/10 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide text-brand-violet">
                    <Zap className="h-3 w-3" />
                    CLOUD AI · MILELE Cloud
                  </span>
                  <span className="text-[0.65rem] text-muted-foreground">
                    streaming
                  </span>
                </div>
                <div className="rounded-2xl rounded-bl-md border border-border/70 bg-background/60 px-3.5 py-2.5 text-sm leading-relaxed text-foreground/90">
                  <p>
                    Here is a balanced 3-day itinerary for Zanzibar, blending
                    Stone Town history, Indian Ocean beaches, and a Spice
                    Tour.
                  </p>
                  <p className="mt-2 font-medium">Day 1 · Stone Town</p>
                  <p className="text-muted-foreground">
                    Morning walking tour through the old town, lunch at the
                    Forodhani night market, sunset dhow cruise.
                  </p>
                  <p className="mt-2 font-medium">Day 2 · Spice &amp; Beach</p>
                  <p className="text-muted-foreground">
                    Spice tour in the morning, afternoon at Nungwi beach with
                    a local seafood dinner.
                  </p>
                  <p className="mt-2 font-medium">Day 3 · Mnemba</p>
                  <p className="text-muted-foreground">
                    Snorkeling at Mnemba Atoll, then a slow afternoon in
                    Kendwa before your flight.
                  </p>
                  <span className="mt-2 inline-block h-3 w-1.5 animate-pulse bg-brand-violet align-middle" />
                </div>
              </div>
            </div>
          </div>

          {/* Composer */}
          <div className="border-t border-border/70 bg-background/40 p-3 sm:p-4">
            <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-background/60 px-3 py-2">
              <input
                type="text"
                placeholder="Ask MILELE anything…"
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                aria-label="Message composer"
              />
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-[0.65rem] text-muted-foreground">
              Responses are generated by MILELE Cloud and stream in real time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
