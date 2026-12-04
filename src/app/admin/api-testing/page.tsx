"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import { PageHeader, StatusBadge, EmptyRow, SectionCard } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FlaskConical, Loader2, Zap, AlertCircle } from "lucide-react";
import { toast } from "sonner";

type Provider = {
  key: string;
  name: string;
  enabled: boolean;
  hasCredential: boolean;
  adapterAvailable: boolean;
  lastTest: {
    id: string;
    status: string;
    httpStatus: number | null;
    latencyMs: number | null;
    errorCategory: string | null;
    errorMessage: string | null;
    createdAt: string;
  } | null;
};

type TestResult = {
  ok: boolean;
  httpStatus?: number;
  latencyMs: number;
  errorCategory?: string;
  errorMessage?: string;
  resultId: string;
};

const DEFAULT_MODELS: Record<string, string> = {
  "milele-cloud": "milele-flash",
  nvidia: "nvidia/llama-3.1-nemotron-70b-instruct",
  openrouter: "openrouter/auto",
  openai: "gpt-4o-mini",
  gemini: "gemini-1.5-flash",
  anthropic: "claude-3-5-haiku-20241022",
};

export default function AdminApiTestingPage() {
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [providerKey, setProviderKey] = React.useState<string>("");
  const [model, setModel] = React.useState("");
  const [useOverride, setUseOverride] = React.useState(false);
  const [keyOverride, setKeyOverride] = React.useState("");
  const [testing, setTesting] = React.useState(false);
  const [result, setResult] = React.useState<TestResult | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.get<Provider[]>("/api/v1/admin/providers");
      setProviders(data);
      if (!providerKey && data.length > 0) {
        const first = data[0].key;
        setProviderKey(first);
        setModel(DEFAULT_MODELS[first] || "");
      }
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setLoading(false);
    }
  }, [providerKey]);

  React.useEffect(() => {
    load();
  }, [load]);

  function onProviderChange(key: string) {
    setProviderKey(key);
    setResult(null);
    setKeyOverride("");
    setUseOverride(false);
    setModel(DEFAULT_MODELS[key] || "");
  }

  async function runTest() {
    if (!providerKey || !model) {
      toast.error("Select a provider and enter a model name.");
      return;
    }
    setTesting(true);
    setResult(null);
    try {
      const res = await adminApi.post<TestResult>(
        `/api/v1/admin/providers/${providerKey}/test`,
        { model, apiKeyOverride: useOverride ? keyOverride : undefined }
      );
      setResult(res);
      if (res.ok) {
        toast.success(`Connection OK · ${res.latencyMs}ms · HTTP ${res.httpStatus ?? 200}`);
      } else {
        toast.error(`Test failed · ${res.errorCategory || "unknown"}`);
      }
      // refresh last test list
      const fresh = await adminApi.get<Provider[]>("/api/v1/admin/providers");
      setProviders(fresh);
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setTesting(false);
    }
  }

  const selectedProvider = providers.find((p) => p.key === providerKey);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="API Connection Testing"
        description="Run real, authenticated requests against any provider to verify credentials and reachability."
        icon={<FlaskConical className="h-5 w-5" />}
      />

      <SectionCard
        title="Run a real test"
        description="Tests make real authenticated requests. Never mock results."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="provider">Provider</Label>
            <Select value={providerKey} onValueChange={onProviderChange} disabled={loading}>
              <SelectTrigger id="provider">
                <SelectValue placeholder="Select provider" />
              </SelectTrigger>
              <SelectContent>
                {providers.map((p) => (
                  <SelectItem key={p.key} value={p.key}>
                    {p.name} ({p.key})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedProvider && (
              <p className="text-[11px] text-muted-foreground">
                Credential:{" "}
                {selectedProvider.hasCredential ? (
                  <Badge variant="outline" className="text-[10px] text-brand-teal border-brand-teal/30">configured</Badge>
                ) : selectedProvider.adapterAvailable ? (
                  <Badge variant="outline" className="text-[10px]">environment</Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] text-destructive border-destructive/30">none</Badge>
                )}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="model">Model</Label>
            <Input id="model" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. gpt-4o-mini" />
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Switch checked={useOverride} onCheckedChange={setUseOverride} id="override" />
            <Label htmlFor="override" className="text-sm font-normal cursor-pointer">
              Use a specific key (not saved, one-time only)
            </Label>
          </div>
          {useOverride && (
            <div className="space-y-2">
              <Label htmlFor="key">API key</Label>
              <Input
                id="key"
                type="password"
                placeholder="Paste a key to test before saving"
                value={keyOverride}
                onChange={(e) => setKeyOverride(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                The key is used only for this request and never stored or logged.
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center gap-3">
          <Button
            onClick={runTest}
            disabled={testing || !providerKey || !model || (useOverride && !keyOverride)}
            className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            Run real test
          </Button>
          {selectedProvider && !selectedProvider.hasCredential && !selectedProvider.adapterAvailable && !useOverride && (
            <span className="flex items-center gap-1 text-xs text-amber-500">
              <AlertCircle className="h-3 w-3" /> No credential configured — use override or save one first.
            </span>
          )}
        </div>

        {result && (
          <div className="mt-5 rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2">
              <StatusBadge status={result.ok ? "pass" : "fail"} />
              <span className="text-sm font-semibold">
                {result.ok ? "Connection successful" : "Connection failed"}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <Detail label="HTTP status" value={result.httpStatus != null ? String(result.httpStatus) : "—"} />
              <Detail label="Latency" value={`${result.latencyMs}ms`} />
              <Detail label="Error category" value={result.errorCategory || "—"} />
              <Detail label="Result ID" value={result.resultId.slice(0, 8)} mono />
            </div>
            {result.errorMessage && (
              <p className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 p-2 text-xs text-destructive">
                {result.errorMessage}
              </p>
            )}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Recent test results"
        description="Last recorded test for each provider."
      >
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : providers.length === 0 ? (
          <EmptyRow>No providers configured.</EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>HTTP</TableHead>
                  <TableHead>Latency</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers.map((p) => (
                  <TableRow key={p.key}>
                    <TableCell className="font-medium">
                      {p.name}
                      <span className="ml-1 text-[10px] font-mono text-muted-foreground">{p.key}</span>
                    </TableCell>
                    <TableCell>
                      {p.lastTest ? <StatusBadge status={p.lastTest.status} /> : <StatusBadge status="untested" />}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {p.lastTest?.httpStatus != null ? p.lastTest.httpStatus : "—"}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {p.lastTest?.latencyMs != null ? `${p.lastTest.latencyMs}ms` : "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {p.lastTest?.errorCategory || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {p.lastTest ? new Date(p.lastTest.createdAt).toLocaleString() : "Never tested"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}
