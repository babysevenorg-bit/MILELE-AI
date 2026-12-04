"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import { PageHeader, SectionCard, EmptyRow } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  Settings,
  ShieldCheck,
  Lock,
  Save,
  Loader2,
  QrCode,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  adminRole: string;
};

type EnrollResponse = { secret: string; otpauthUri: string };

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="Admin Settings"
        description="MFA enrollment, system configuration keys, and account metadata."
        icon={<Settings className="h-5 w-5" />}
      />
      <Tabs defaultValue="mfa" className="w-full">
        <TabsList>
          <TabsTrigger value="mfa"><ShieldCheck className="h-3.5 w-3.5 mr-1.5" /> MFA</TabsTrigger>
          <TabsTrigger value="system"><Settings className="h-3.5 w-3.5 mr-1.5" /> System settings</TabsTrigger>
        </TabsList>
        <TabsContent value="mfa" className="mt-4">
          <MfaSection />
        </TabsContent>
        <TabsContent value="system" className="mt-4">
          <SystemSettingsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------------------------------------------------------------------

function MfaSection() {
  const [user, setUser] = React.useState<AdminUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [enroll, setEnroll] = React.useState<EnrollResponse | null>(null);
  const [enrolling, setEnrolling] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [verifying, setVerifying] = React.useState(false);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [disableOpen, setDisableOpen] = React.useState(false);
  const [disabling, setDisabling] = React.useState(false);

  React.useEffect(() => {
    adminApi
      .get<AdminUser>("/api/v1/admin/auth/me")
      .then(setUser)
      .catch((e) => toast.error((e as AdminApiError).message))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    if (!enroll) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    import("qrcode")
      .then((QRCode) => QRCode.toDataURL(enroll.otpauthUri))
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        /* QR rendering optional */
      });
    return () => {
      active = false;
    };
  }, [enroll]);

  async function startEnrollment() {
    setEnrolling(true);
    try {
      const res = await adminApi.post<EnrollResponse>("/api/v1/admin/auth/mfa/enroll");
      setEnroll(res);
      setCode("");
      toast.success("MFA enrollment started. Verify with your authenticator app.");
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setEnrolling(false);
    }
  }

  async function verify() {
    if (!/^\d{6}$/.test(code)) {
      toast.error("Enter the 6-digit code from your authenticator.");
      return;
    }
    setVerifying(true);
    try {
      await adminApi.post("/api/v1/admin/auth/mfa/verify", { code });
      toast.success("MFA enabled. Future logins will require a TOTP code.");
      setEnroll(null);
      setCode("");
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setVerifying(false);
    }
  }

  async function disableMfa() {
    setDisabling(true);
    try {
      await adminApi.post("/api/v1/admin/auth/mfa/disable");
      toast.success("MFA disabled. Re-enroll at any time.");
      setDisableOpen(false);
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setDisabling(false);
    }
  }

  if (loading) {
    return <Skeleton className="h-64 w-full rounded-xl" />;
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Administrator account"
        description="The currently signed-in admin user."
      >
        {user ? (
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <Field label="Email" value={user.email} />
            <Field label="Name" value={user.name || "—"} />
            <Field label="Role" value={`${user.role} · ${user.adminRole}`} />
          </div>
        ) : (
          <EmptyRow>Could not load admin user.</EmptyRow>
        )}
      </SectionCard>

      <SectionCard
        title="Multi-factor authentication (TOTP)"
        description="Time-based one-time passwords via Google Authenticator, 1Password, etc."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDisableOpen(true)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" /> Disable MFA
          </Button>
        }
      >
        {!enroll ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Click below to generate a new TOTP secret. The secret is encrypted at rest with
              AES-256-GCM and only shown once during enrollment.
            </p>
            <Button
              onClick={startEnrollment}
              disabled={enrolling}
              className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
            >
              {enrolling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              Enroll MFA (TOTP)
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <div className="space-y-2">
                {qrDataUrl ? (
                  <div className="rounded-lg border bg-white p-2 w-fit">
                    <img src={qrDataUrl} alt="MFA enrollment QR code" className="h-40 w-40" />
                  </div>
                ) : (
                  <div className="h-40 w-40 rounded-lg border grid place-items-center text-muted-foreground">
                    <QrCode className="h-8 w-8" />
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground text-center">
                  Scan with an authenticator app
                </p>
              </div>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">Secret (manual entry)</Label>
                  <code className="block rounded-md border bg-muted/40 p-2 font-mono text-xs tracking-[0.2em] break-all">
                    {enroll.secret}
                  </code>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">otpauth URI</Label>
                  <code className="block rounded-md border bg-muted/40 p-2 font-mono text-[10px] break-all">
                    {enroll.otpauthUri}
                  </code>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Add to Google Authenticator / 1Password manually using this secret if the QR
                  code does not scan.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="space-y-1 flex-1">
                <Label htmlFor="code" className="text-xs">Verification code</Label>
                <Input
                  id="code"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="font-mono tracking-[0.4em] text-center"
                />
              </div>
              <Button
                onClick={verify}
                disabled={verifying || code.length !== 6}
                className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
              >
                {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                Verify &amp; enable
              </Button>
            </div>
          </div>
        )}
      </SectionCard>

      <AlertDialog open={disableOpen} onOpenChange={setDisableOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable MFA?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the TOTP enrollment from your admin account. You will no longer be
              prompted for a verification code on login. Only do this if you have lost access
              to your authenticator device.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={disabling}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={disableMfa}
              disabled={disabling}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {disabling ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Disable MFA
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-sm font-medium truncate">{value}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------

function SystemSettingsSection() {
  const [settings, setSettings] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [key, setKey] = React.useState("");
  const [value, setValue] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.get<Record<string, string>>("/api/v1/admin/settings");
      setSettings(data);
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!key.trim()) {
      toast.error("Enter a setting key.");
      return;
    }
    setSaving(true);
    try {
      await adminApi.patch("/api/v1/admin/settings", { key: key.trim(), value });
      toast.success(`Setting "${key.trim()}" saved.`);
      setKey("");
      setValue("");
      load();
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setSaving(false);
    }
  }

  const entries = Object.entries(settings).sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <div className="space-y-4">
      <SectionCard
        title="System settings"
        description="Key-value configuration stored in the database."
      >
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : entries.length === 0 ? (
          <EmptyRow>No settings stored yet.</EmptyRow>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map(([k, v]) => (
                  <TableRow key={k}>
                    <TableCell className="font-mono text-xs">{k}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {v.length > 80 ? `${v.slice(0, 80)}…` : v || <span className="text-muted-foreground">(empty)</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1 flex-1">
            <Label htmlFor="set-key" className="text-xs">Key</Label>
            <Input
              id="set-key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="e.g. maintenance.banner"
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1 flex-1">
            <Label htmlFor="set-val" className="text-xs">Value</Label>
            <Input
              id="set-val"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Text value (max 2000 chars)"
            />
          </div>
          <Button
            onClick={save}
            disabled={saving || !key.trim()}
            className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save
          </Button>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 mt-0.5 text-brand-violet shrink-0" />
          <p>
            Settings are stored in the database. Sensitive configuration must remain in
            environment variables — never store API keys, secrets, or credentials here.
          </p>
        </div>
      </SectionCard>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="text-[10px] font-mono">{entries.length} keys</Badge>
        <span>Last refreshed on page reload.</span>
      </div>
    </div>
  );
}
