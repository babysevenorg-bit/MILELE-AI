"use client";

import * as React from "react";
import type { MessageDto } from "@/types";
import { Markdown, CopyButton } from "./markdown";
import { SourceBadge } from "./source-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, Pencil, Loader2, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function MessageItem({
  message,
  userName,
  onRegenerate,
  onEdit,
  isLastAssistant,
  streaming,
}: {
  message: MessageDto & { _streaming?: boolean };
  userName?: string | null;
  onRegenerate?: () => void;
  onEdit?: () => void;
  isLastAssistant?: boolean;
  streaming?: boolean;
}) {
  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";
  const isError = message.status === "error";
  const isStreaming = streaming || message._streaming || message.status === "streaming";

  return (
    <div className={cn("group flex gap-3 sm:gap-4", isUser && "flex-row-reverse")}>
      <Avatar className="h-8 w-8 shrink-0">
        {isUser ? (
          <AvatarFallback className="bg-muted text-foreground text-xs">
            {(userName || "U").slice(0, 1).toUpperCase()}
          </AvatarFallback>
        ) : (
          <AvatarFallback className="bg-brand-violet/15 text-brand-violet text-xs">
            M
          </AvatarFallback>
        )}
      </Avatar>

      <div className={cn("min-w-0 flex-1 space-y-1.5", isUser && "flex flex-col items-end")}>
        <div className={cn("flex items-center gap-2", isUser && "flex-row-reverse")}>
          <span className="text-xs font-medium">
            {isUser ? (userName?.split(" ")[0] || "You") : "MILELE AI"}
          </span>
          {isAssistant && !isStreaming && (
            <SourceBadge
              provider={message.provider}
              model={message.model}
              executionSource={message.executionSource}
            />
          )}
          {isAssistant && isStreaming && (
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> streaming
            </span>
          )}
        </div>

        <div
          className={cn(
            "rounded-2xl px-4 py-3 max-w-full",
            isUser
              ? "bg-brand-violet text-white rounded-tr-sm"
              : isError
              ? "bg-destructive/10 border border-destructive/30 rounded-tl-sm"
              : "bg-card border rounded-tl-sm"
          )}
        >
          {isError ? (
            <div className="flex items-start gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Couldn't generate a response.</p>
                <p className="text-xs opacity-80 mt-0.5">{message.errorMessage}</p>
              </div>
            </div>
          ) : message.content ? (
            isUser ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
            ) : (
              <Markdown content={message.content} />
            )
          ) : isStreaming ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="flex gap-1">
                <span className="h-2 w-2 rounded-full bg-brand-violet/60 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-2 w-2 rounded-full bg-brand-violet/60 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-2 w-2 rounded-full bg-brand-violet/60 animate-bounce" />
              </span>
            </div>
          ) : null}
        </div>

        {/* actions */}
        {!isStreaming && (
          <div
            className={cn(
              "flex items-center gap-1 opacity-0 transition group-hover:opacity-100",
              isUser && "flex-row-reverse"
            )}
          >
            {message.content && <CopyButton text={message.content} />}
            {isAssistant && isLastAssistant && onRegenerate && (
              <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={onRegenerate}>
                <RefreshCw className="h-3 w-3" /> Regenerate
              </Button>
            )}
            {isUser && onEdit && (
              <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={onEdit}>
                <Pencil className="h-3 w-3" /> Edit
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export { UserIcon };
