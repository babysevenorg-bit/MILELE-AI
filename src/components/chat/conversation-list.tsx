"use client";

import * as React from "react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import type { ConversationDto } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import { toast } from "sonner";
import {
  MessageSquare,
  Pin,
  Plus,
  Search,
  Trash2,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export function ConversationList({
  onSelected,
}: {
  onSelected?: () => void;
}) {
  const { activeConversationId, setActiveConversation } = useAppStore();
  const [items, setItems] = React.useState<ConversationDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState("");
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const convs = await api.get<ConversationDto[]>("/api/v1/conversations");
      setItems(convs);
    } catch {
      toast.error("Could not load conversations.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  // refresh list when active conversation changes (title may update)
  React.useEffect(() => {
    if (activeConversationId) {
      const t = setTimeout(load, 600);
      return () => clearTimeout(t);
    }
  }, [activeConversationId, load]);

  const filtered = React.useMemo(() => {
    if (!q.trim()) return items;
    const lq = q.toLowerCase();
    return items.filter(
      (c) =>
        c.title.toLowerCase().includes(lq) ||
        (c.lastMessagePreview || "").toLowerCase().includes(lq)
    );
  }, [items, q]);

  async function newChat() {
    setCreating(true);
    try {
      const conv = await api.post<ConversationDto>("/api/v1/conversations", {});
      await load();
      setActiveConversation(conv.id);
      onSelected?.();
    } catch {
      toast.error("Could not start a conversation.");
    } finally {
      setCreating(false);
    }
  }

  async function rename(id: string, current: string) {
    const title = prompt("Rename conversation", current);
    if (!title) return;
    try {
      await api.patch(`/api/v1/conversations/${id}`, { title });
      await load();
    } catch {
      toast.error("Could not rename.");
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    try {
      await api.del(`/api/v1/conversations/${deleteId}`);
      if (activeConversationId === deleteId) setActiveConversation(null);
      await load();
      toast.success("Deleted.");
    } catch {
      toast.error("Could not delete.");
    } finally {
      setDeleteId(null);
    }
  }

  const pinned = filtered.filter((c) => c.pinned);
  const rest = filtered.filter((c) => !c.pinned);

  return (
    <div className="flex h-full flex-col border-r bg-sidebar/40">
      <div className="p-3 space-y-2 border-b">
        <Button
          onClick={newChat}
          disabled={creating}
          className="w-full bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
        >
          <Plus className="h-4 w-4" /> New conversation
        </Button>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-8 pl-8 text-sm"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {loading ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              {q ? "No matches." : "No conversations yet."}
            </div>
          ) : (
            <>
              {pinned.length > 0 && (
                <SectionLabel>
                  <Pin className="h-3 w-3" /> Pinned
                </SectionLabel>
              )}
              {pinned.map((c) => (
                <ConvRow
                  key={c.id}
                  conv={c}
                  active={c.id === activeConversationId}
                  onClick={() => {
                    setActiveConversation(c.id);
                    onSelected?.();
                  }}
                  onRename={() => rename(c.id, c.title)}
                  onDelete={() => setDeleteId(c.id)}
                />
              ))}
              {rest.length > 0 && pinned.length > 0 && (
                <SectionLabel>Recent</SectionLabel>
              )}
              {rest.map((c) => (
                <ConvRow
                  key={c.id}
                  conv={c}
                  active={c.id === activeConversationId}
                  onClick={() => {
                    setActiveConversation(c.id);
                    onSelected?.();
                  }}
                  onRename={() => rename(c.id, c.title)}
                  onDelete={() => setDeleteId(c.id)}
                />
              ))}
            </>
          )}
        </div>
      </ScrollArea>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the conversation and all its messages.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-2 pt-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1">
      {children}
    </div>
  );
}

function ConvRow({
  conv,
  active,
  onClick,
  onRename,
  onDelete,
}: {
  conv: ConversationDto;
  active: boolean;
  onClick: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "group relative rounded-lg px-2.5 py-2 cursor-pointer transition",
        active ? "bg-brand-violet/10" : "hover:bg-accent/60"
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-2">
        <MessageSquare
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0",
            active ? "text-brand-violet" : "text-muted-foreground"
          )}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            {conv.pinned && <Pin className="h-3 w-3 text-brand-violet shrink-0" />}
            <p className={cn("truncate text-sm font-medium", active && "text-brand-violet")}>
              {conv.title}
            </p>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {conv.lastMessagePreview || "No messages yet"}
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            {formatDistanceToNow(new Date(conv.updatedAt), { addSuffix: true })}
            {conv.messageCount ? ` · ${conv.messageCount} msgs` : ""}
          </p>
        </div>
      </div>
      <div className="absolute right-1.5 top-1.5 hidden gap-0.5 group-hover:flex">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRename();
          }}
          className="rounded p-1 text-muted-foreground hover:bg-background hover:text-foreground"
          aria-label="Rename"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="rounded p-1 text-muted-foreground hover:bg-background hover:text-destructive"
          aria-label="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
