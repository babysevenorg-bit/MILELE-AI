"use client";

import * as React from "react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import type { MessageDto, ConversationDto } from "@/types";
import { ModelSelector } from "./model-selector";
import { MessageItem } from "./message-item";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  ArrowUp,
  Loader2,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

type StreamingEvent =
  | { type: "meta"; conversationId: string; provider: string; model: string }
  | { type: "delta"; content: string }
  | { type: "done"; conversationId: string; message: MessageDto; meta: unknown }
  | { type: "error"; code: string; message: string };

export function ChatPanel({
  conversationId,
  onClose,
}: {
  conversationId: string;
  onClose?: () => void;
}) {
  const { user, setActiveConversation, refreshUser } = useAppStore();
  const [messages, setMessages] = React.useState<MessageDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [input, setInput] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const [provider, setProvider] = React.useState(
    user?.preferences?.defaultProvider || "milele-cloud"
  );
  const [model, setModel] = React.useState(
    user?.preferences?.defaultModel || "milele-flash"
  );
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editText, setEditText] = React.useState("");
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [convMeta, setConvMeta] = React.useState<ConversationDto | null>(null);

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  // Load messages when conversation changes
  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setMessages([]);
    api
      .get<MessageDto[]>(`/api/v1/conversations/${conversationId}/messages`)
      .then((msgs) => {
        if (active) setMessages(msgs);
      })
      .catch(() => {
        if (active) toast.error("Could not load conversation.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    api.get<ConversationDto>(`/api/v1/conversations/${conversationId}`).then((c) => {
      if (active) {
        setConvMeta(c);
        if (c.providerId) setProvider(c.providerId);
        if (c.modelId) setModel(c.modelId);
      }
    }).catch(() => {});

    // initial prompt stashed by dashboard quick-start
    const stash = sessionStorage.getItem(`milele:initial-prompt:${conversationId}`);
    if (stash) {
      sessionStorage.removeItem(`milele:initial-prompt:${conversationId}`);
      if (active) {
        setInput(stash);
        // auto-send shortly after mount
        setTimeout(() => send(stash, { provider, model }), 300);
      }
    }

    return () => {
      active = false;
    };
  }, [conversationId]);

  // Auto-scroll
  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function streamChat(payload: {
    content: string;
    provider: string;
    model: string;
    regenerateMessageId?: string;
    editMessageId?: string;
  }) {
    setStreaming(true);
    // optimistic assistant placeholder
    const placeholderId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: placeholderId,
        conversationId,
        role: "assistant",
        content: "",
        provider: payload.provider,
        model: payload.model,
        executionSource: "cloud",
        inputTokens: null,
        outputTokens: null,
        status: "streaming",
        errorMessage: null,
        createdAt: new Date().toISOString(),
      },
    ]);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch("/api/v1/ai/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          content: payload.content,
          provider: payload.provider,
          model: payload.model,
          regenerateMessageId: payload.regenerateMessageId,
          editMessageId: payload.editMessageId,
        }),
        signal: ctrl.signal,
      });

      if (!res.ok || !res.body) {
        let msg = "Request failed.";
        try {
          const j = await res.json();
          msg = j?.error?.message || msg;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalMessage: MessageDto | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line.startsWith("data:")) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          let evt: StreamingEvent;
          try {
            evt = JSON.parse(payloadStr);
          } catch {
            continue;
          }
          switch (evt.type) {
            case "delta":
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === placeholderId
                    ? { ...m, content: m.content + evt.content }
                    : m
                )
              );
              break;
            case "done":
              finalMessage = evt.message;
              break;
            case "error":
              throw new Error(evt.message);
            case "meta":
              // conversation created/confirmed
              break;
          }
        }
      }

      // Sync final state from the server so the UI always reflects truth
      // (real message ids, tokens, status) — deltas already provided live preview.
      try {
        const fresh = await api.get<MessageDto[]>(
          `/api/v1/conversations/${conversationId}/messages`
        );
        setMessages(fresh);
      } catch {
        // fall back to local accumulated state
        if (finalMessage) {
          setMessages((prev) =>
            prev.map((m) => (m.id === placeholderId ? finalMessage! : m))
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === placeholderId ? { ...m, status: "completed" } : m
            )
          );
        }
      }
      refreshUser().catch(() => {});
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Streaming failed.";
      if ((e as Error).name === "AbortError") {
        setMessages((prev) => prev.filter((m) => m.id !== placeholderId));
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === placeholderId
              ? { ...m, status: "error", errorMessage: msg }
              : m
          )
        );
        toast.error(msg);
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  async function send(
    content: string,
    opts: { provider: string; model: string; regenerateMessageId?: string; editMessageId?: string } = { provider, model }
  ) {
    const text = content.trim();
    if (!text || streaming) return;
    // optimistic user message (only for new/edit not regenerate)
    if (!opts.regenerateMessageId && !opts.editMessageId) {
      const userMsg: MessageDto = {
        id: `temp-user-${Date.now()}`,
        conversationId,
        role: "user",
        content: text,
        provider: null,
        model: null,
        executionSource: null,
        inputTokens: null,
        outputTokens: null,
        status: "completed",
        errorMessage: null,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
    }
    setInput("");
    await streamChat({
      content: text,
      provider: opts.provider,
      model: opts.model,
      regenerateMessageId: opts.regenerateMessageId,
      editMessageId: opts.editMessageId,
    });
  }

  function regenerate() {
    // find last assistant message id
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;
    // remove the last assistant message locally; server will also drop it + later
    setMessages((prev) => prev.filter((m) => m.id !== lastAssistant.id));
    streamChat({
      content: "",
      provider,
      model,
      regenerateMessageId: lastAssistant.id,
    });
  }

  function startEdit(messageId: string) {
    const msg = messages.find((m) => m.id === messageId);
    if (!msg) return;
    setEditingId(messageId);
    setEditText(msg.content);
  }

  function submitEdit() {
    if (!editingId) return;
    const text = editText.trim();
    if (!text) return;
    setEditingId(null);
    // optimistic: replace content + drop subsequent messages
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === editingId);
      if (idx < 0) return prev;
      const updated = [...prev];
      updated[idx] = { ...updated[idx], content: text };
      return updated.slice(0, idx + 1);
    });
    streamChat({ content: text, provider, model, editMessageId: editingId });
  }

  function stopStreaming() {
    abortRef.current?.abort();
  }

  async function renameConversation() {
    const title = prompt("Rename conversation", convMeta?.title || "");
    if (!title || !conversationId) return;
    try {
      const updated = await api.patch<ConversationDto>(
        `/api/v1/conversations/${conversationId}`,
        { title }
      );
      setConvMeta(updated);
      toast.success("Renamed.");
    } catch {
      toast.error("Could not rename.");
    }
  }

  async function togglePin() {
    if (!conversationId) return;
    try {
      const updated = await api.patch<ConversationDto>(
        `/api/v1/conversations/${conversationId}`,
        { pinned: !convMeta?.pinned }
      );
      setConvMeta(updated);
    } catch {
      toast.error("Could not update.");
    }
  }

  async function deleteConversation() {
    if (!conversationId) return;
    try {
      await api.del(`/api/v1/conversations/${conversationId}`);
      toast.success("Conversation deleted.");
      setActiveConversation(null);
      onClose?.();
    } catch {
      toast.error("Could not delete.");
    }
  }

  const lastAssistantId = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return messages[i].id;
    }
    return null;
  }, [messages]);

  const empty = messages.length === 0 && !loading;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex h-14 items-center gap-2 border-b px-3 sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {convMeta?.title || "Conversation"}
          </p>
        </div>
        <ModelSelector
          provider={provider}
          model={model}
          onChange={(p, m) => {
            setProvider(p);
            setModel(m);
          }}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={renameConversation}>
              <Pencil className="h-4 w-4" /> Rename
            </DropdownMenuItem>
            <DropdownMenuItem onClick={togglePin}>
              {convMeta?.pinned ? (
                <>
                  <PinOff className="h-4 w-4" /> Unpin
                </>
              ) : (
                <>
                  <Pin className="h-4 w-4" /> Pin
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {onClose && (
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto milele-scroll">
        <div className="mx-auto max-w-3xl px-3 py-6 sm:px-4 space-y-6">
          {loading ? (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 rounded bg-muted animate-pulse" />
                    <div className="h-16 rounded-lg bg-muted animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : empty ? (
            <EmptyConversation
              onPick={(p) => {
                setInput(p);
                send(p, { provider, model });
              }}
            />
          ) : (
            messages.map((m) => {
              const tempId = m.id.startsWith("temp-");
              return (
                <MessageItem
                  key={m.id}
                  message={m}
                  userName={user?.name}
                  streaming={tempId && m.status === "streaming"}
                  isLastAssistant={m.id === lastAssistantId}
                  onRegenerate={m.id === lastAssistantId && !streaming ? regenerate : undefined}
                  onEdit={m.role === "user" && !streaming ? () => startEdit(m.id) : undefined}
                />
              );
            })
          )}
        </div>
      </div>

      {/* Edit bar */}
      {editingId && (
        <div className="border-t bg-muted/40 px-3 sm:px-4 py-2">
          <div className="mx-auto max-w-3xl">
            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>Editing message — replies after it will be regenerated.</span>
              <button onClick={() => setEditingId(null)} className="hover:text-foreground">
                Cancel
              </button>
            </div>
            <Textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="min-h-[60px] resize-none"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submitEdit();
                }
              }}
            />
            <div className="mt-1 flex justify-end">
              <Button size="sm" onClick={submitEdit}>
                Send
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Composer */}
      <div className="border-t px-3 sm:px-4 py-3">
        <div className="mx-auto max-w-3xl">
          <div className="relative rounded-2xl border bg-card focus-within:border-brand-violet/40 focus-within:ring-2 focus-within:ring-brand-violet/10 transition">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message MILELE AI..."
              className="min-h-[56px] max-h-[200px] resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 pr-12"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input, { provider, model });
                }
              }}
              disabled={streaming}
            />
            <div className="absolute bottom-2 right-2">
              {streaming ? (
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8"
                  onClick={stopStreaming}
                  aria-label="Stop"
                >
                  <Loader2 className="h-4 w-4 animate-spin" />
                </Button>
              ) : (
                <Button
                  size="icon"
                  className="h-8 w-8 bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
                  onClick={() => send(input, { provider, model })}
                  disabled={!input.trim()}
                  aria-label="Send"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
          <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
            Cloud AI · streaming · Enter to send, Shift+Enter for newline
          </p>
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the conversation and all its messages. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={deleteConversation}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EmptyConversation({ onPick }: { onPick: (p: string) => void }) {
  const prompts = [
    "Explain quantum computing in simple terms",
    "Write a TypeScript function to debounce another function",
    "Give me 5 creative names for a coffee shop",
    "Help me draft a polite follow-up email",
  ];
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-violet/10 text-brand-violet">
        <ArrowUp className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold">How can I help today?</h2>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm">
        Ask anything, or start from one of these.
      </p>
      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 w-full max-w-xl">
        {prompts.map((p) => (
          <button
            key={p}
            onClick={() => onPick(p)}
            className="rounded-lg border bg-card p-3 text-left text-sm transition hover:border-brand-violet/40 hover:bg-accent/40"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
