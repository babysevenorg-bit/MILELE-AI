"use client";

import { create } from "zustand";
import { api, clearAuthToken } from "@/lib/api-client";
import type { AuthUser } from "@/types";

export type ChatView = "landing" | "login" | "signup" | "onboarding" | "app";
export type AppSection =
  | "dashboard"
  | "chat"
  | "discover"
  | "models"
  | "profile"
  | "settings"
  | "usage";

type State = {
  user: AuthUser | null;
  bootstrapped: boolean;
  bootstrapping: boolean;
  view: ChatView;
  section: AppSection;
  activeConversationId: string | null;
  // marketing scroll target (anchor id)
  scrollTarget: string | null;
};

type Actions = {
  bootstrap: () => Promise<void>;
  setUser: (u: AuthUser | null) => void;
  refreshUser: () => Promise<void>;
  setView: (v: ChatView) => void;
  setSection: (s: AppSection) => void;
  setActiveConversation: (id: string | null) => void;
  setScrollTarget: (t: string | null) => void;
  logout: () => Promise<void>;
};

export const useAppStore = create<State & Actions>((set, get) => ({
  user: null,
  bootstrapped: false,
  bootstrapping: false,
  view: "landing",
  section: "dashboard",
  activeConversationId: null,
  scrollTarget: null,

  bootstrap: async () => {
    if (get().bootstrapping || get().bootstrapped) return;
    set({ bootstrapping: true });
    try {
      const user = await api.get<AuthUser>("/api/v1/auth/me").catch(() => null);
      if (user) {
        set({
          user,
          view: user.profile?.onboarded ? "app" : "onboarding",
          section: "dashboard",
          bootstrapped: true,
          bootstrapping: false,
        });
      } else {
        set({ user: null, view: "landing", bootstrapped: true, bootstrapping: false });
      }
    } catch {
      set({ user: null, view: "landing", bootstrapped: true, bootstrapping: false });
    }
  },

  setUser: (u) => {
    if (u) {
      set({
        user: u,
        view: u.profile?.onboarded ? "app" : "onboarding",
        section: "dashboard",
      });
    } else {
      set({ user: null, view: "landing", activeConversationId: null });
    }
  },

  refreshUser: async () => {
    const u = await api.get<AuthUser>("/api/v1/auth/me").catch(() => null);
    if (u) set({ user: u });
  },

  setView: (v) => set({ view: v }),
  setSection: (s) => set({ section: s }),
  setActiveConversation: (id) => set({ activeConversationId: id, section: "chat", view: "app" }),
  setScrollTarget: (t) => set({ scrollTarget: t }),

  logout: async () => {
    try {
      await api.post("/api/v1/auth/logout");
    } catch {
      /* ignore */
    }
    clearAuthToken();
    set({ user: null, view: "landing", activeConversationId: null, section: "dashboard" });
  },
}));
