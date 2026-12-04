"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/admin/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Cloud, Save, FlaskConical, Loader2, KeyRound, Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Provider = {
  key: string;
  name: string;
  description: string | null;
  enabled: boolean;
  priority: number;
  isDefault: boolean;
  timeoutMs: number;
  rateLimitRpm: number | null;
  source: string;
  config: Record<string, unknown> | null;
  adapterAvailable: boolean;
  adapterReason: string | null;
  hasCredential: boolean;
  credentialHint: string | null;
  lastTest: {
    id: string;
    status: string;
    httpStatus: number | null;
    latencyMs: number | null;
    errorCategory: string | null;
    errorMessage: string | null;
    createdAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
};

type TestResult = {
  ok: boolean;
  httpStatus?: number;
  latencyMs: number;
  errorCategory?: string;
  errorMessage?: string;
  resultId: string;
};

export default function AdminProvidersPage() {
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [testing, setTesting] = React.useState<string | null>(null);
  const [credDialog, setCredDialog] = React.useState<Provider | null>(null);
  const [testDialog, setTestDialog] = React.useState<Provider | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.get<Provider[]>("/api/v1/admin/providers");
      setProviders(data);
    } catch {
      toast.error("Could not load providers.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function toggleEnabled(p: Provider, enabled: boolean) {
    setProviders((prev) => prev.map((x) => (x.key === p.key ? { ...x, enabled } : x)));
    try {
      await adminApi.patch(`/api/v1/admin/providers/${p.key}`, { enabled });
      toast.success(`${p.name} ${enabled ? "enabled" : "disabled"}.`);
    } catch (e) {
      setProviders((prev) => prev.map((x) => (x.key === p.key ? { ...x, enabled: !enabled } : x)));
      toast.error((e as AdminApiError).message);
    }
  }

  async function setDefault(p: Provider) {
    try {
      await adminApi.patch(`/api/v1/admin/providers/${p.key}`, { isDefault: true });
      toast.success(`${p.name} set as default.`);
      load();
    } catch (e) {
      toast.error((e as AdminApiError).message);
    }
  }

  async function runTest(p: Provider, model: string, apiKeyOverride?: string) {
    setTesting(p.key);
    try {
      const result = await adminApi.post<TestResult>(
        `/api/v1/admin/providers/${p.key}/test`,
        { model, apiKeyOverride }
      );
      if (result.ok) {
        toast.success(`${p.name}: connection OK (${result.latencyMs}ms).`);
      } else {
        toast.error(`${p.name}: ${result.errorMessage || "test failed"} (${result.errorCategory || "unknown"}).`);
      }
      load();
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setTesting(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="Cloud AI Providers"
        description="Configure providers, encrypt credentials, and verify live connections."
        icon={<Cloud className="h-5 w-5" />}
      />

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-xl border bg-card animate-pulse" />
          ))}
        </div>
      ) : providers.length === 0 ? (
        <EmptyRow>No providers registered.</EmptyRow>
      ) : (
        <div className="space-y-3">
          {providers.map((p) => (
            <ProviderCard
              key={p.key}
              provider={p}
              onToggle={(enabled) => toggleEnabled(p, enabled)}
              onSetDefault={() => setDefault(p)}
              onTest={() => setTestDialog(p)}
              onCredential={() => setCredDialog(p)}
              testing={testing === p.key}
            />
          ))}
        </div>
      )}

      {credDialog && (
        <CredentialDialog
          provider={credDialog}
          onClose={() => setCredDialog(null)}
          onSaved={() => {
            setCredDialog(null);
            load();
          }}
        />
      )}

      {testDialog && (
        <TestDialog
          provider={testDialog}
          onClose={() => setTestDialog(null)}
          onTest={(model, key) => runTest(testDialog, model, key)}
        />
      )}
    </div>
  );
}

function ProviderCard({
  provider: p,
  onToggle,
  onSetDefault,
  onTest,
  onCredential,
  testing,
}: {
  provider: Provider;
  onToggle: (enabled: boolean) => void;
  onSetDefault: () => void;
  onTest: () => void;
  onCredential: () => void;
  testing: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">{p.name}</h3>
              <Badge variant="outline" className="text-[10px] font-mono">{p.key}</Badge>
              {p.isDefault && (
                <Badge className="bg-brand-violet/15 text-brand-violet text-[10px]">
                  <Star className="h-3 w-3 mr-0.5" /> Default
                </Badge>
              )}
              <StatusBadge status={p.enabled ? "enabled" : "disabled"} />
            </div>
            <p className="text-sm text-muted-foreground">
              {p.description || (p.adapterReason ? `Adapter: ${p.adapterReason}` : "No description.")}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>Priority: <span className="font-medium text-foreground">{p.priority}</span></span>
              <span>Timeout: <span className="font-medium text-foreground">{p.timeoutMs}ms</span></span>
              {p.rateLimitRpm && <span>Rate limit: <span className="font-medium text-foreground">{p.rateLimitRpm} rpm</span></span>}
              <span>Source: <span className="font-medium text-foreground capitalize">{p.source}</span></span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-muted-foreground">Credential:</span>
              {p.hasCredential ? (
                <Badge variant="outline" className="text-[10px] font-mono">{p.credentialHint}</Badge>
              ) : p.adapterAvailable ? (
                <Badge variant="outline" className="text-[10px] text-brand-teal border-brand-teal/30">environment-managed</Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] text-muted-foreground">none</Badge>
              )}
            </div>
            {p.lastTest && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">Last test:</span>
                <StatusBadge status={p.lastTest.status} />
                {p.lastTest.latencyMs != null && <span className="text-muted-foreground">{p.lastTest.latencyMs}ms</span>}
                {p.lastTest.httpStatus && <span className="text-muted-foreground">HTTP {p.lastTest.httpStatus}</span>}
                <span className="text-muted-foreground">{new Date(p.lastTest.createdAt).toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:items-end">
            <div className="flex items-center gap-2">
              <Switch checked={p.enabled} onCheckedChange={onToggle} />
              <span className="text-xs text-muted-foreground">{p.enabled ? "Enabled" : "Disabled"}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {!p.isDefault && (
                <Button variant="ghost" size="sm" onClick={onSetDefault}>
                  <Star className="h-3.5 w-3.5" /> Set default
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={onCredential}>
                <KeyRound className="h-3.5 w-3.5" /> Credential
              </Button>
              <Button
                size="sm"
                onClick={onTest}
                disabled={testing}
                className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
              >
                {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FlaskConical className="h-3.5 w-3.5" />}
                Test connection
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CredentialDialog({
  provider,
  onClose,
  onSaved,
}: {
  provider: Provider;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [apiKey, setApiKey] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function save() {
    if (!apiKey || apiKey.length < 8) {
      toast.error("API key is too short.");
      return;
    }
    setSaving(true);
    try {
      const result = await adminApi.post<{ saved: boolean; hint: string }>(
        `/api/v1/admin/providers/${provider.key}/credentials`,
        { apiKey }
      );
      toast.success(`Credential saved (masked: ${result.hint}).`);
      onSaved();
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-violet" /> {provider.name} credential
          </DialogTitle>
          <DialogDescription>
            The key is encrypted (AES-256-GCM) before storage. It is never returned in full
            after saving. Saving a new key rotates the previous one.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {provider.hasCredential && (
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              <p className="text-muted-foreground">Current credential (masked):</p>
              <p className="font-mono text-xs mt-1">{provider.credentialHint}</p>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="apiKey">New API key</Label>
            <Input
              id="apiKey"
              type="password"
              placeholder="Paste provider API key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoFocus
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving || !apiKey} className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <Save className="h-4 w-4" /> Encrypt & save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TestDialog({
  provider,
  onClose,
  onTest,
}: {
  provider: Provider;
  onClose: () => void;
  onTest: (model: string, apiKeyOverride?: string) => void;
}) {
  // Get the provider's catalog models (from the static registry via the models endpoint
  // would be ideal, but we can derive a sensible default here).
  const defaultModels: Record<string, string> = {
    "milele-cloud": "milele-flash",
    nvidia: "nvidia/llama-3.1-nemotron-70b-instruct",
    openrouter: "openrouter/auto",
    openai: "gpt-4o-mini",
    gemini: "gemini-1.5-flash",
    anthropic: "claude-3-5-haiku-20241022",
  };
  const [model, setModel] = React.useState(defaultModels[provider.key] || "");
  const [useOverride, setUseOverride] = React.useState(false);
  const [key, setKey] = React.useState("");

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-brand-violet" /> Test {provider.name}
          </DialogTitle>
          <DialogDescription>
            Sends a real, minimal authenticated request to the provider. Never mock results.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="model">Model to test</Label>
            <Input id="model" value={model} onChange={(e) => setModel(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={useOverride} onCheckedChange={setUseOverride} />
            <span className="text-sm">Test with a specific key (not saved)</span>
          </div>
          {useOverride && (
            <div className="space-y-2">
              <Label htmlFor="key">API key (one-time, not stored)</Label>
              <Input id="key" type="password" placeholder="Paste key to test before saving" value={key} onChange={(e) => setKey(e.target.value)} />
            </div>
          )}
          {!useOverride && !provider.hasCredential && !provider.adapterAvailable && (
            <p className="text-xs text-amber-500">
              No credential configured. Save one first or enable the override above.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => {
              onTest(model, useOverride ? key : undefined);
              onClose();
            }}
            disabled={!model || (useOverride && !key)}
            className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
          >
            <FlaskConical className="h-4 w-4" /> Run real test
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
