"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/admin/ui";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollText, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

type AuditLog = {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  success: boolean;
  actor: { id: string; email: string; name: string | null } | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  correlationId: string | null;
  createdAt: string;
};

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = React.useState<AuditLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState("");

  const load = React.useCallback(async (action?: string) => {
    setLoading(true);
    try {
      const url = action
        ? `/api/v1/admin/audit?action=${encodeURIComponent(action)}&limit=200`
        : `/api/v1/admin/audit?limit=200`;
      const data = await adminApi.get<AuditLog[]>(url);
      setLogs(data);
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  // Debounced filter
  React.useEffect(() => {
    const t = setTimeout(() => load(filter.trim() || undefined), 350);
    return () => clearTimeout(t);
  }, [filter, load]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Every administrative action is recorded with actor, target, and outcome."
        icon={<ScrollText className="h-5 w-5" />}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by action (e.g. user.suspended, model.update)…"
            className="pl-9 font-mono text-xs"
          />
        </div>
        <span className="text-xs text-muted-foreground">
          {logs.length} event{logs.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <EmptyRow>No audit events match.</EmptyRow>
        ) : (
          <ScrollArea className="h-[600px]">
            <Table>
              <TableHeader className="sticky top-0 bg-card z-10">
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <span className="font-mono text-xs">{a.action}</span>
                    </TableCell>
                    <TableCell>
                      {a.actor ? (
                        <div className="flex flex-col">
                          <span className="text-sm">{a.actor.email}</span>
                          {a.actor.name && (
                            <span className="text-[11px] text-muted-foreground">{a.actor.name}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">system</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {a.resourceType ? (
                        <div className="flex flex-col gap-0.5">
                          <Badge variant="outline" className="text-[10px] w-fit">
                            {a.resourceType}
                          </Badge>
                          {a.resourceId && (
                            <span className="font-mono text-[11px] text-muted-foreground truncate max-w-[200px]">
                              {a.resourceId}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={a.success ? "active" : "error"} />
                    </TableCell>
                    <TableCell className="text-[11px] font-mono text-muted-foreground">
                      {a.ip || "—"}
                    </TableCell>
                    <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {new Date(a.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </div>

      <div className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 mt-0.5 text-brand-violet shrink-0" />
        <p>
          Audit logs never contain API keys, session tokens, or sensitive authorization data.
          Metadata captured is limited to action-relevant identifiers (e.g. provider key,
          target user id) and is reviewed before logging.
        </p>
      </div>
    </div>
  );
}
