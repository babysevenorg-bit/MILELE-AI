"use client";

import * as React from "react";
import { useAppStore } from "@/stores/app-store";
import { LandingPage } from "@/components/marketing/landing-page";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { SignupForm } from "@/components/auth/signup-form";
import { Onboarding } from "@/components/onboarding/onboarding";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { ModelsView } from "@/components/models/models-view";
import { ProfileView } from "@/components/profile/profile-view";
import { SettingsView } from "@/components/settings/settings-view";
import { UsageView } from "@/components/usage/usage-view";
import { DiscoverView } from "@/components/discover/discover-view";
import { MileleLogo } from "@/components/milele-logo";

export default function Home() {
  const { bootstrapped, bootstrapping, bootstrap, view, section, scrollTarget, setScrollTarget } =
    useAppStore();

  React.useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // scroll to marketing anchor when arriving with a target
  React.useEffect(() => {
    if (view === "landing" && scrollTarget) {
      const t = scrollTarget;
      setScrollTarget(null);
      requestAnimationFrame(() => {
        const el = document.getElementById(t);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      });
    }
  }, [view, scrollTarget, setScrollTarget]);

  if (bootstrapping || !bootstrapped) {
    return <BootSplash />;
  }

  if (view === "landing") return <LandingPage />;

  if (view === "login")
    return (
      <AuthShell title="Sign in" subtitle="Welcome back to MILELE AI.">
        <LoginForm />
      </AuthShell>
    );

  if (view === "signup")
    return (
      <AuthShell
        title="Create your account"
        subtitle="One account. Cloud intelligence today, mobile-native tomorrow."
      >
        <SignupForm />
      </AuthShell>
    );

  if (view === "onboarding") return <Onboarding />;

  // App shell
  return (
    <AppShell>
      {section === "dashboard" && <DashboardView />}
      {section === "chat" && <ChatWorkspace />}
      {section === "discover" && <DiscoverView />}
      {section === "models" && <ModelsView />}
      {section === "profile" && <ProfileView />}
      {section === "settings" && <SettingsView />}
      {section === "usage" && <UsageView />}
    </AppShell>
  );
}

function BootSplash() {
  return (
    <div className="min-h-screen grid place-items-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="milele-glow-strong rounded-2xl">
          <MileleLogo withWordmark={false} className="[&_svg]:h-12 [&_svg]:w-12" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-brand-violet animate-bounce [animation-delay:-0.3s]" />
          <span className="h-2 w-2 rounded-full bg-brand-violet animate-bounce [animation-delay:-0.15s]" />
          <span className="h-2 w-2 rounded-full bg-brand-violet animate-bounce" />
          <span className="ml-1">Loading MILELE AI</span>
        </div>
      </div>
    </div>
  );
}
