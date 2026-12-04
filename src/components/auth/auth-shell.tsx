"use client";

import * as React from "react";
import Link from "next/link";
import { MileleLogo } from "@/components/milele-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAppStore } from "@/stores/app-store";
import { ArrowLeft, ShieldCheck, Cloud, Smartphone } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const setView = useAppStore((s) => s.setView);
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <button
            onClick={() => setView("landing")}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <Link href="/" onClick={(e) => { e.preventDefault(); setView("landing"); }}>
            <MileleLogo />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 grid lg:grid-cols-2">
        {/* Brand panel */}
        <section className="relative hidden lg:flex flex-col justify-between overflow-hidden p-12 bg-gradient-to-br from-brand-navy via-background to-background">
          <div className="absolute inset-0 milele-aurora opacity-70" />
          <div className="absolute inset-0 milele-grid-bg milele-radial-fade opacity-40" />
          <div className="relative">
            <MileleLogo className="[&_svg]:h-10 [&_svg]:w-10 [&>span:last-child]:text-2xl" />
            <h2 className="mt-10 text-4xl font-semibold leading-tight tracking-tight max-w-md">
              <span className="milele-gradient-text">Intelligence</span> without boundaries.
            </h2>
            <p className="mt-4 text-muted-foreground max-w-md">
              One account. One identity. Cloud intelligence on the web — and, through
              MILELE mobile, on-device AI everywhere you go.
            </p>
          </div>

          <div className="relative space-y-4 max-w-md">
            <FeatureRow
              icon={<Cloud className="h-5 w-5 text-brand-violet" />}
              title="Cloud AI, today"
              desc="Streaming responses across multiple providers — right in your browser."
            />
            <FeatureRow
              icon={<Smartphone className="h-5 w-5 text-brand-teal" />}
              title="On-device AI, mobile"
              desc="Downloadable models & offline conversations via MILELE mobile (in development)."
            />
            <FeatureRow
              icon={<ShieldCheck className="h-5 w-5 text-brand-violet" />}
              title="Private by design"
              desc="Hashed credentials, server-side sessions, per-user conversation ownership."
            />
          </div>
        </section>

        {/* Form panel */}
        <section className="flex flex-col justify-center px-4 py-12">
          <div className="mx-auto w-full max-w-md">
            <div className="lg:hidden mb-8 flex justify-center">
              <MileleLogo />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-muted-foreground">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </section>
      </main>
    </div>
  );
}

function FeatureRow({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex gap-3 rounded-xl border bg-card/60 p-4 backdrop-blur-sm">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-background/60 border">
        {icon}
      </div>
      <div>
        <p className="font-medium leading-tight">{title}</p>
        <p className="text-sm text-muted-foreground mt-1">{desc}</p>
      </div>
    </div>
  );
}
