"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { adminApi, setAdminToken, AdminApiError } from "@/lib/admin-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

type SetupResult = { user: { email: string }; token: string; mfaRequired: boolean };

export default function AdminSetupPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [available, setAvailable] = React.useState<boolean | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    adminApi.get<{ available: boolean }>("/api/v1/admin/bootstrap")
      .then((result) => setAvailable(result.available))
      .catch(() => setAvailable(false));
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await adminApi.post<SetupResult>("/api/v1/admin/bootstrap", { name, email, password });
      setAdminToken(result.token);
      toast.success("First administrator created.");
      router.replace("/admin/dashboard");
    } catch (error) {
      const apiError = error as AdminApiError;
      toast.error(apiError.message || "Admin setup failed.");
      if (apiError.status === 409) setAvailable(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-background px-4">
      <section className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-violet/10 text-brand-violet">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Set up MILELE Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">Create the first administrator account.</p>
        </div>

        {available === null ? (
          <div className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">Checking setup status…</div>
        ) : !available ? (
          <div className="space-y-4 rounded-2xl border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">First-admin setup is closed. Sign in with an existing admin account.</p>
            <Button className="w-full" onClick={() => router.replace("/admin/login")}>Go to admin sign in</Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border bg-card p-6">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Admin email</Label>
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} />
              <p className="text-xs text-muted-foreground">Use the email configured as ADMIN_BOOTSTRAP_EMAIL in Vercel.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={128} />
              <p className="text-xs text-muted-foreground">At least 8 characters, including a letter and a number.</p>
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-gradient-to-br from-brand-violet to-brand-indigo text-white">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create first admin
            </Button>
            <p className="text-center text-xs text-muted-foreground">This one-time setup closes as soon as the first admin is created.</p>
          </form>
        )}
      </section>
    </main>
  );
}
