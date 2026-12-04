"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { adminApi, setAdminToken, AdminApiError } from "@/lib/admin-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, Loader2, Lock, Mail, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { MileleLogo } from "@/components/milele-logo";

type LoginResult =
  | { mfaRequired: false; user: any; token: string }
  | { mfaRequired: true; user: any };

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [totpCode, setTotpCode] = React.useState("");
  const [mfaRequired, setMfaRequired] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [setupAvailable, setSetupAvailable] = React.useState(false);

  React.useEffect(() => {
    adminApi.get<{ available: boolean }>("/api/v1/admin/bootstrap")
      .then((result) => setSetupAvailable(result.available))
      .catch(() => setSetupAvailable(false));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await adminApi.post<LoginResult>("/api/v1/admin/auth/login", {
        email,
        password,
        totpCode: totpCode || undefined,
      });
      if (result.mfaRequired) {
        setMfaRequired(true);
        toast.info("Enter your 6-digit verification code.");
      } else {
        setAdminToken(result.token);
        toast.success("Admin session established.");
        router.replace("/admin/dashboard");
      }
    } catch (e) {
      const err = e as AdminApiError;
      toast.error(err.message || "Admin sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <div className="absolute inset-0 milele-aurora opacity-30 pointer-events-none" />
      <div className="relative w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-violet/10 text-brand-violet milele-glow">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">MILELE Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Private administrative control centre
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border bg-card p-6 milele-glow"
        >
          {!mfaRequired ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="email">Administrator email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="owner@milele.ai"
                    className="pl-9"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="pl-9"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="totp">Verification code</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="totp"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="000000"
                  className="pl-9 tracking-[0.3em] text-center"
                  value={totpCode}
                  onChange={(e) =>
                    setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  required
                  autoFocus
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Enter the 6-digit code from your authenticator app.
              </p>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mfaRequired ? "Verify & sign in" : "Sign in to admin console"}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Restricted area. All access is logged and audited.
          </p>
          {setupAvailable && (
            <p className="text-center text-sm text-muted-foreground">
              First time here? <a href="/admin/setup" className="font-medium text-brand-violet hover:underline">Set up the first admin</a>
            </p>
          )}
        </form>

        <div className="mt-6 flex justify-center">
          <MileleLogo withWordmark={false} className="opacity-40" />
        </div>
      </div>
    </div>
  );
}
