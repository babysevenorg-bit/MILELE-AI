"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/stores/app-store";
import { api, ApiError, setAuthToken, type AuthResult } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Mail, Lock } from "lucide-react";

export function LoginForm() {
  const setUser = useAppStore((s) => s.setUser);
  const setView = useAppStore((s) => s.setView);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [show, setShow] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const router = useRouter();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      const { user, token } = await api.post<AuthResult>("/api/v1/auth/login", { email, password });
      setAuthToken(token);
      setUser(user);
      toast.success(`Welcome back${user.name ? `, ${user.name}` : ""}.`);
      router.refresh();
    } catch (e) {
      const err = e as ApiError;
      if (err.code === "VALIDATION_ERROR") {
        const details = (err.details as { path: string; message: string }[]) || [];
        const map: Record<string, string> = {};
        for (const d of details) map[d.path] = d.message;
        setErrors(map);
      } else {
        toast.error(err.message || "Sign in failed.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="pl-9"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <button
            type="button"
            onClick={() => toast.info("Password reset is available in settings after sign-in.")}
            className="text-xs text-brand-violet hover:underline"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            className="pl-9 pr-9"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-to-br from-brand-violet to-brand-indigo text-white hover:opacity-90"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Sign in
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        New to MILELE AI?{" "}
        <button
          type="button"
          onClick={() => setView("signup")}
          className="text-brand-violet hover:underline font-medium"
        >
          Create an account
        </button>
      </p>
    </form>
  );
}
