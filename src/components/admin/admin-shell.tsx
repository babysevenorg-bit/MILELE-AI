"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { adminApi, getAdminToken, clearAdminToken } from "@/lib/admin-client";
import { MileleLogo } from "@/components/milele-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  LayoutDashboard,
  Cloud,
  Boxes,
  FlaskConical,
  BarChart3,
  Users,
  Activity,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/providers", label: "Providers", icon: Cloud },
  { href: "/admin/models", label: "Models", icon: Boxes },
  { href: "/admin/api-testing", label: "API Testing", icon: FlaskConical },
  { href: "/admin/usage", label: "Usage", icon: BarChart3 },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/system-health", label: "System Health", icon: Activity },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  adminRole: string;
};

function NavList({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-brand-violet/10 text-brand-violet"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = React.useState<AdminUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Login page renders without the shell + without an auth check.
  const isLogin = pathname === "/admin/login";

  React.useEffect(() => {
    if (isLogin) return;
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    adminApi
      .get<AdminUser>("/api/v1/admin/auth/me")
      .then((u) => setUser(u))
      .catch(() => {
        clearAdminToken();
        router.replace("/admin/login");
      })
      .finally(() => setLoading(false));
  }, [router, isLogin]);

  if (isLogin) return <>{children}</>;

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-brand-violet animate-pulse" />
          <p className="text-sm text-muted-foreground">Securing admin session…</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const initials = (user.email || "A").slice(0, 2).toUpperCase();

  async function logout() {
    try {
      await adminApi.post("/api/v1/auth/logout");
    } catch {
      /* ignore */
    }
    clearAdminToken();
    toast.success("Signed out of admin console.");
    router.replace("/admin/login");
  }

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r bg-sidebar/50">
        <div className="flex h-16 items-center border-b px-4">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand-violet" />
            <span className="font-semibold tracking-tight">
              MILELE<span className="text-brand-violet"> Admin</span>
            </span>
          </Link>
        </div>
        <div className="px-3 py-2">
          <span className="px-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Control Centre
          </span>
        </div>
        <div className="px-3 pb-2">
          <NavList pathname={pathname} />
        </div>
        <div className="mt-auto p-3 border-t">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition"
          >
            <MileleLogo withWordmark={false} className="[&_svg]:h-5 [&_svg]:w-5" />
            Back to application
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Admin navigation</SheetTitle>
              <div className="flex h-16 items-center border-b px-4">
                <ShieldCheck className="h-5 w-5 text-brand-violet mr-2" />
                <span className="font-semibold">MILELE Admin</span>
              </div>
              <div className="p-3">
                <NavList pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="lg:hidden flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand-violet" />
            <span className="font-semibold">Admin</span>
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
                  <div className="hidden sm:flex flex-col items-start">
                    <span className="text-sm font-medium leading-none">{user.email}</span>
                    <span className="text-[10px] text-muted-foreground capitalize">
                      {user.role.replace("_", " ")}
                    </span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
                  <Settings className="h-4 w-4" /> Admin settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/")}>
                  <MileleLogo withWordmark={false} className="[&_svg]:h-4 [&_svg]:w-4" /> View application
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={logout}>
                  <LogOut className="h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
