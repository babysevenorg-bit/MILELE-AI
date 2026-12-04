"use client";

import * as React from "react";
import { useAppStore } from "@/stores/app-store";
import { ConversationList } from "./conversation-list";
import { ChatPanel } from "./chat-panel";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MessageSquare, Plus } from "lucide-react";
import { api } from "@/lib/api-client";
import type { ConversationDto } from "@/types";
import { toast } from "sonner";

export function ChatWorkspace() {
  const { activeConversationId, setActiveConversation } = useAppStore();
  const [mobileShowPanel, setMobileShowPanel] = React.useState(false);

  // when active conversation changes on mobile, show the panel
  React.useEffect(() => {
    if (activeConversationId) setMobileShowPanel(true);
  }, [activeConversationId]);

  async function newChat() {
    try {
      const conv = await api.post<ConversationDto>("/api/v1/conversations", {});
      setActiveConversation(conv.id);
    } catch {
      toast.error("Could not start a conversation.");
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Conversation list — desktop */}
      <div className="hidden md:block w-72 shrink-0">
        <ConversationList />
      </div>

      {/* Conversation list — mobile (when no panel shown) */}
      {!mobileShowPanel && (
        <div className="flex-1 md:hidden">
          <ConversationList onSelected={() => setMobileShowPanel(true)} />
        </div>
      )}

      {/* Chat panel */}
      {activeConversationId ? (
        <div className={cnMobilePanel(mobileShowPanel)}>
          {/* mobile back button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              className="absolute left-2 top-2 z-10"
              onClick={() => setMobileShowPanel(false)}
            >
              <ArrowLeft className="h-4 w-4" /> Chats
            </Button>
          </div>
          <ChatPanel
            conversationId={activeConversationId}
            onClose={() => setMobileShowPanel(false)}
          />
        </div>
      ) : (
        // desktop empty state
        <div className="hidden md:flex flex-1 items-center justify-center">
          <div className="text-center max-w-sm">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-violet/10 text-brand-violet">
              <MessageSquare className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-semibold">Select or start a conversation</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your conversations are saved securely and sync across your devices.
            </p>
            <Button
              onClick={newChat}
              className="mt-4 bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
            >
              <Plus className="h-4 w-4" /> New conversation
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function cnMobilePanel(show: boolean) {
  return [
    "flex-1 min-w-0 flex-col",
    show ? "flex" : "hidden md:flex",
  ].join(" ");
}
