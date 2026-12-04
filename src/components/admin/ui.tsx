"use client";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function PageHeader({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {icon && (
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-violet/10 text-brand-violet">
            {icon}
          </div>
        )}
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "violet",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "violet" | "teal" | "amber" | "destructive";
}) {
  const toneClass =
    tone === "teal"
      ? "text-brand-teal bg-brand-teal/10"
      : tone === "amber"
      ? "text-amber-500 bg-amber-500/10"
      : tone === "destructive"
      ? "text-destructive bg-destructive/10"
      : "text-brand-violet bg-brand-violet/10";
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        {icon && <div className={cn("grid h-10 w-10 place-items-center rounded-lg", toneClass)}>{icon}</div>}
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold tabular-nums">{value}</p>
          {hint && <p className="text-[10px] text-muted-foreground truncate">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export function SectionCard({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pass: "text-brand-teal border-brand-teal/30 bg-brand-teal/10",
    active: "text-brand-teal border-brand-teal/30 bg-brand-teal/10",
    enabled: "text-brand-teal border-brand-teal/30 bg-brand-teal/10",
    fail: "text-destructive border-destructive/30 bg-destructive/10",
    error: "text-destructive border-destructive/30 bg-destructive/10",
    suspended: "text-destructive border-destructive/30 bg-destructive/10",
    revoked: "text-destructive border-destructive/30 bg-destructive/10",
    untested: "text-muted-foreground border-border",
    disabled: "text-muted-foreground border-border",
    rotated: "text-amber-500 border-amber-500/30 bg-amber-500/10",
  };
  const cls = map[status] || "text-muted-foreground border-border";
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize", cls)}>
      {status}
    </span>
  );
}

export function EmptyRow({ children }: { children: React.ReactNode }) {
  return <div className="py-8 text-center text-sm text-muted-foreground">{children}</div>;
}
