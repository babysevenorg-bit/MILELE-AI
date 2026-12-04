"use client";

import * as React from "react";
import Link from "next/link";
import { useAppStore, type AppSection } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import type { ConversationDto } from "@/types";
import { MileleLogo } from "@/components/milele-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LayoutDashboard,
  MessageSquare,
  Boxes,
  User as UserIcon,
  Settings as SettingsIcon,
  BarChart3,
  LogOut,
  Menu,
  Plus,
  ChevronRight,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const NAV: { key: AppSection; label: string; icon: React.ElementType }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "chat", label: "Chat", icon: MessageSquare },
  { key: "discover", label: "Discover", icon: Compass },
  { key: "models", label: "Models", icon: Boxes },
  { key: "usage", label: "Usage", icon: BarChart3 },
  { key: "profile", label: "Profile", icon: UserIcon },
  { key: "settings", label: "Settings", icon: SettingsIcon },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, section, setSection, setActiveConversation, logout } = useAppStore();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const initials = React.useMemo(() => {
    const base = user?.name || user?.email || "U";
    return base
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }, [user]);

  const NavList = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="space-y-1">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = section === item.key;
        return (
          <button
            key={item.key}
            onClick={() => {
              setSection(item.key);
              onNavigate?.();
            }}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-brand-violet/10 text-brand-violet"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
            {active && <ChevronRight className="ml-auto h-4 w-4" />}
          </button>
        );
      })}
    </nav>
  );

  const NewChatButton = ({ onDone }: { onDone?: () => void }) => {
    const [creating, setCreating] = React.useState(false);
    return (
      <Button
        variant="default"
        className="w-full bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
        disabled={creating}
        onClick={async () => {
          setCreating(true);
          try {
            const conv = await api.post<ConversationDto>("/api/v1/conversations", {});
            setActiveConversation(conv.id);
            onDone?.();
          } catch (e) {
            toast.error("Could not start a new conversation.");
          } finally {
            setCreating(false);
          }
        }}
      >
        <Plus className="h-4 w-4" /> New conversation
      </Button>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r bg-sidebar/50">
          <div className="flex h-16 items-center border-b px-4">
            <Link href="/" onClick={(e) => { e.preventDefault(); useAppStore.getState().setView("landing"); }}>
              <MileleLogo />
            </Link>
          </div>
          <div className="p-3">
            <NewChatButton />
          </div>
          <div className="px-3 pb-2 pt-2">
            <NavList />
          </div>
          <div className="mt-auto p-3 border-t">
            <div className="flex items-center gap-3">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-brand-violet/15 text-brand-violet text-xs font-medium">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user?.name || "User"}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar */}
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl">
            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="flex h-16 items-center border-b px-4">
                  <MileleLogo />
                </div>
                <div className="p-3">
                  <NewChatButton onDone={() => setMobileOpen(false)} />
                </div>
                <div className="px-3">
                  <NavList onNavigate={() => setMobileOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>

            <div className="lg:hidden">
              <MileleLogo withWordmark={false} />
            </div>

            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-brand-violet/15 text-brand-violet text-xs font-medium">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline text-sm font-medium">
                      {user?.name || "Account"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span className="font-medium">{user?.name || "User"}</span>
                      <span className="text-xs text-muted-foreground font-normal truncate">
                        {user?.email}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setSection("profile")}>
                    <UserIcon className="h-4 w-4" /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSection("settings")}>
                    <SettingsIcon className="h-4 w-4" /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSection("usage")}>
                    <BarChart3 className="h-4 w-4" /> Usage
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={async () => {
                      await logout();
                      toast.success("Signed out.");
                    }}
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 min-h-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
