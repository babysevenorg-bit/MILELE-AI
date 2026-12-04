"use client";

import * as React from "react";
import { adminApi, AdminApiError } from "@/lib/admin-client";
import { PageHeader, StatusBadge, EmptyRow } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Users, Search, Loader2, ShieldBan, RotateCcw } from "lucide-react";
import { toast } from "sonner";

type User = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  emailVerified: string | null;
  createdAt: string;
  _count: { conversations: number; usageRecords: number; sessions: number };
};

export default function AdminUsersPage() {
  const [users, setUsers] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [pendingSuspend, setPendingSuspend] = React.useState<User | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async (q?: string) => {
    setLoading(true);
    try {
      const url = q ? `/api/v1/admin/users?q=${encodeURIComponent(q)}` : "/api/v1/admin/users";
      const data = await adminApi.get<User[]>(url);
      setUsers(data);
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  React.useEffect(() => {
    load();
  }, [load]);

  // Debounced search
  React.useEffect(() => {
    const t = setTimeout(() => load(query.trim() || undefined), 350);
    return () => clearTimeout(t);
  }, [query, load]);

  async function setStatus(u: User, status: "active" | "suspended") {
    setBusyId(u.id);
    try {
      await adminApi.patch(`/api/v1/admin/users/${u.id}/status`, { status });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, status } : x)));
      toast.success(
        status === "suspended"
          ? `${u.email} suspended. All sessions revoked.`
          : `${u.email} reactivated.`
      );
    } catch (e) {
      toast.error((e as AdminApiError).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="User Management"
        description="Search users, suspend abusive accounts, reactivate when safe."
        icon={<Users className="h-5 w-5" />}
      />

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by email or name…"
          className="pl-9"
        />
      </div>

      <div className="rounded-xl border bg-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <EmptyRow>No users found.</EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Conversations</TableHead>
                  <TableHead className="text-right">Usage records</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const isSuper = u.role === "super_admin";
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.email}</TableCell>
                      <TableCell className="text-muted-foreground">{u.name || "—"}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            isSuper
                              ? "text-brand-violet border-brand-violet/30"
                              : "text-muted-foreground"
                          }
                        >
                          {u.role.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell><StatusBadge status={u.status} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {u._count.conversations}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {u._count.usageRecords}
                      </TableCell>
                      <TableCell className="text-right">
                        {isSuper ? (
                          <span className="text-[11px] text-muted-foreground">Protected</span>
                        ) : u.status === "suspended" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === u.id}
                            onClick={() => setStatus(u, "active")}
                          >
                            {busyId === u.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            Reactivate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === u.id}
                            onClick={() => setPendingSuspend(u)}
                            className="text-destructive hover:text-destructive"
                          >
                            <ShieldBan className="h-3.5 w-3.5" />
                            Suspend
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Showing up to 200 most recent users. Passwords and conversation contents are never
        surfaced — admin actions only see usage counts and account metadata.
      </p>

      {pendingSuspend && (
        <AlertDialog open onOpenChange={(o) => !o && setPendingSuspend(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Suspend {pendingSuspend.email}?</AlertDialogTitle>
              <AlertDialogDescription>
                This immediately revokes all active sessions for the user. The account remains
                in the database and can be reactivated at any time. Audit log entries are
                recorded automatically.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setStatus(pendingSuspend, "suspended");
                  setPendingSuspend(null);
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Suspend user
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
