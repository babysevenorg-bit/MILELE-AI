"use client";

import * as React from "react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import type { AuthUser, ProviderDto, ModelDto } from "@/types";
import { COUNTRIES } from "@/lib/countries";
import { LANGUAGES } from "@/lib/languages";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Globe,
  Languages,
  Palette,
  Sparkles,
  Shield,
  Bell,
  Loader2,
  Monitor,
  Smartphone,
  Trash2,
  LogOut,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

type SessionDto = {
  id: string;
  platform: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  current: boolean;
};

export function SettingsView() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage general, AI, privacy, security and notifications.</p>
      </div>
      <Tabs defaultValue="general">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto">
          <TabsTrigger value="general" className="gap-1.5"><Globe className="h-3.5 w-3.5" /> General</TabsTrigger>
          <TabsTrigger value="ai" className="gap-1.5"><Sparkles className="h-3.5 w-3.5" /> AI</TabsTrigger>
          <TabsTrigger value="privacy" className="gap-1.5"><Shield className="h-3.5 w-3.5" /> Privacy</TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5"><Shield className="h-3.5 w-3.5" /> Security</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5"><Bell className="h-3.5 w-3.5" /> Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="general"><GeneralSettings /></TabsContent>
        <TabsContent value="ai"><AISettings /></TabsContent>
        <TabsContent value="privacy"><PrivacySettings /></TabsContent>
        <TabsContent value="security"><SecuritySettings /></TabsContent>
        <TabsContent value="notifications"><NotificationSettings /></TabsContent>
      </Tabs>
    </div>
  );
}

function usePrefs() {
  const { user, refreshUser } = useAppStore();
  const [saving, setSaving] = React.useState(false);
  const patch = async (data: Record<string, unknown>) => {
    setSaving(true);
    try {
      await api.patch<AuthUser>("/api/v1/preferences", data);
      await refreshUser();
      toast.success("Preferences saved.");
    } catch {
      toast.error("Could not save.");
    } finally {
      setSaving(false);
    }
  };
  return { user, saving, patch };
}

function GeneralSettings() {
  const { user, patch, saving } = usePrefs();
  const { setTheme } = useTheme();
  const [country, setCountry] = React.useState(user?.profile?.country || "");
  const [language, setLanguage] = React.useState(user?.profile?.language || "en");

  // theme from user prefs
  const themePref = user?.preferences?.theme || "system";

  async function saveCountryLang() {
    // update profile via onboarding endpoint (also sets regional prefs)
    try {
      await api.post<AuthUser>("/api/v1/onboarding", { country, language });
      await patch({ theme: themePref });
      toast.success("Regional preferences updated.");
      (await import("@/stores/app-store")).useAppStore.getState().refreshUser();
    } catch {
      toast.error("Could not update.");
    }
  }

  return (
    <SettingsCard
      icon={<Globe className="h-4 w-4 text-brand-violet" />}
      title="General"
      desc="Language, country, theme and accessibility."
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><Languages className="h-4 w-4" /> Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <ScrollArea className="h-56">
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </SelectItem>
                  ))}
                </ScrollArea>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><Globe className="h-4 w-4" /> Country</Label>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select country" /></SelectTrigger>
              <SelectContent>
                <ScrollArea className="h-56">
                  {COUNTRIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </SelectItem>
                  ))}
                </ScrollArea>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2"><Palette className="h-4 w-4" /> Theme</Label>
          <RadioGroup
            value={themePref}
            onValueChange={(v) => {
              setTheme(v);
              patch({ theme: v });
            }}
            className="grid grid-cols-3 gap-2"
          >
            {["light", "dark", "system"].map((t) => (
              <Label
                key={t}
                htmlFor={t}
                className={cn(
                  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border p-3 text-sm capitalize transition",
                  themePref === t ? "border-brand-violet bg-brand-violet/5 text-brand-violet" : "hover:bg-accent"
                )}
              >
                <RadioGroupItem value={t} id={t} className="sr-only" />
                {t === "system" ? <Monitor className="h-4 w-4" /> : null}
                {t}
              </Label>
            ))}
          </RadioGroup>
        </div>

        <div className="flex justify-end">
          <Button onClick={saveCountryLang} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save regional preferences
          </Button>
        </div>
      </div>
    </SettingsCard>
  );
}

function AISettings() {
  const { user, patch, saving } = usePrefs();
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

  const defaultProvider = user?.preferences?.defaultProvider || "milele-cloud";
  const defaultModel = user?.preferences?.defaultModel || "milele-flash";
  const responsePreference = user?.preferences?.responsePreference || "balanced";

  return (
    <SettingsCard
      icon={<Sparkles className="h-4 w-4 text-brand-violet" />}
      title="AI preferences"
      desc="Default provider, model and response style."
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Default provider</Label>
            <Select
              value={defaultProvider}
              onValueChange={(v) => patch({ defaultProvider: v })}
            >
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {providers.filter((p) => p.available).map((p) => (
                  <SelectItem key={p.key} value={p.key}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Default model</Label>
            <Select
              value={`${defaultProvider}::${defaultModel}`}
              onValueChange={(v) => {
                const [p, m] = v.split("::");
                patch({ defaultProvider: p, defaultModel: m });
              }}
            >
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {providers.filter((p) => p.available).map((p) => (
                  <SelectGroup key={p.key}>
                    <SelectLabel>{p.name}</SelectLabel>
                    {models.filter((m) => m.providerKey === p.key && m.platformSupport.web).map((m) => (
                      <SelectItem key={m.key} value={`${p.key}::${m.key}`}>{m.name}</SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Response style</Label>
          <RadioGroup
            value={responsePreference}
            onValueChange={(v) => patch({ responsePreference: v })}
            className="grid grid-cols-3 gap-2"
          >
            {[
              { v: "concise", l: "Concise" },
              { v: "balanced", l: "Balanced" },
              { v: "detailed", l: "Detailed" },
            ].map((o) => (
              <Label
                key={o.v}
                htmlFor={o.v}
                className={cn(
                  "flex cursor-pointer items-center justify-center rounded-lg border p-3 text-sm transition",
                  responsePreference === o.v ? "border-brand-violet bg-brand-violet/5 text-brand-violet" : "hover:bg-accent"
                )}
              >
                <RadioGroupItem value={o.v} id={o.v} className="sr-only" />
                {o.l}
              </Label>
            ))}
          </RadioGroup>
        </div>
        {saving && <p className="text-xs text-muted-foreground">Saving...</p>}
      </div>
    </SettingsCard>
  );
}

function PrivacySettings() {
  const { user, patch } = usePrefs();
  const convStorage = user?.preferences?.conversationStorage || "enabled";
  const accountPrivacy = user?.preferences?.accountPrivacy || "private";

  async function exportData() {
    try {
      const [convs, usage] = await Promise.all([
        api.get("/api/v1/conversations"),
        api.get("/api/v1/usage"),
      ]);
      const blob = new Blob([JSON.stringify({ conversations: convs, usage }, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `milele-ai-export-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported.");
    } catch {
      toast.error("Export failed.");
    }
  }

  return (
    <SettingsCard
      icon={<Shield className="h-4 w-4 text-brand-violet" />}
      title="Privacy"
      desc="Conversation storage, data export and account privacy."
    >
      <div className="space-y-5">
        <Row
          title="Conversation storage"
          desc="Save conversations to your account so they sync across devices."
          control={
            <Switch
              checked={convStorage === "enabled"}
              onCheckedChange={(c) => patch({ conversationStorage: c ? "enabled" : "disabled" })}
            />
          }
        />
        <Row
          title="Account privacy"
          desc="Control whether your profile is discoverable."
          control={
            <Select value={accountPrivacy} onValueChange={(v) => patch({ accountPrivacy: v })}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="public">Public</SelectItem>
              </SelectContent>
            </Select>
          }
        />
        <Row
          title="Data export"
          desc="Download your conversations and usage as JSON."
          control={<Button variant="outline" size="sm" onClick={exportData}>Export</Button>}
        />
      </div>
    </SettingsCard>
  );
}

function SecuritySettings() {
  const { logout } = useAppStore();
  const [sessions, setSessions] = React.useState<SessionDto[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const s = await api.get<SessionDto[]>("/api/v1/auth/sessions");
      setSessions(s);
    } catch {
      toast.error("Could not load sessions.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function revoke(id: string) {
    try {
      await api.del(`/api/v1/auth/sessions?id=${id}`);
      await load();
      toast.success("Session revoked.");
    } catch (e) {
      toast.error("Could not revoke.");
    }
  }

  async function signOutAll() {
    // revoke all non-current then logout
    for (const s of sessions.filter((x) => !x.current)) {
      await api.del(`/api/v1/auth/sessions?id=${s.id}`).catch(() => {});
    }
    await logout();
    toast.success("Signed out everywhere.");
    window.location.href = "/";
  }

  return (
    <SettingsCard
      icon={<Shield className="h-4 w-4 text-brand-violet" />}
      title="Security"
      desc="Active sessions and sign-out management."
    >
      <div className="space-y-4">
        <div className="space-y-2">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active sessions.</p>
          ) : (
            sessions.map((s) => {
              const isMobile = s.platform === "android" || s.platform === "ios";
              return (
                <div key={s.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-muted">
                    {isMobile ? <Smartphone className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium capitalize">{s.platform || "Web"}</p>
                      {s.current && <Badge className="text-[10px] bg-brand-violet/15 text-brand-violet">This device</Badge>}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {s.ip || "—"} · {new Date(s.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!s.current && (
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => revoke(s.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>
        <div className="flex justify-end">
          <Button variant="outline" onClick={signOutAll}>
            <LogOut className="h-4 w-4" /> Sign out everywhere
          </Button>
        </div>
      </div>
    </SettingsCard>
  );
}

function NotificationSettings() {
  const { user, patch } = usePrefs();
  const email = user?.preferences?.emailNotifications ?? true;
  const product = user?.preferences?.productNotifications ?? true;

  return (
    <SettingsCard
      icon={<Bell className="h-4 w-4 text-brand-violet" />}
      title="Notifications"
      desc="Choose what MILELE AI can reach out about."
    >
      <div className="space-y-5">
        <Row
          title="Email notifications"
          desc="Account, security and product emails."
          control={<Switch checked={email} onCheckedChange={(c) => patch({ emailNotifications: c })} />}
        />
        <Row
          title="Product notifications"
          desc="New models, features and improvements."
          control={<Switch checked={product} onCheckedChange={(c) => patch({ productNotifications: c })} />}
        />
      </div>
    </SettingsCard>
  );
}

function SettingsCard({
  icon,
  title,
  desc,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">{icon} {title}</CardTitle>
        <CardDescription>{desc}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Row({
  title,
  desc,
  control,
}: {
  title: string;
  desc: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}
