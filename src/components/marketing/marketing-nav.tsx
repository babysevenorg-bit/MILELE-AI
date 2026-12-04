"use client";

import * as React from "react";
import { Menu, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
  SheetTitle,
} from "@/components/ui/sheet";
import { MileleLogo } from "@/components/milele-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAppStore } from "@/stores/app-store";
import { scrollToSection, scrollToTop } from "./scroll-utils";
import { cn } from "@/lib/utils";

type NavLink = { label: string; id: string };

const NAV_LINKS: NavLink[] = [
  { label: "Features", id: "features" },
  { label: "Models", id: "models" },
  { label: "About", id: "about" },
  { label: "Privacy", id: "privacy" },
  { label: "FAQ", id: "faq" },
];

export function MarketingNav() {
  const setView = useAppStore((s) => s.setView);
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNavClick = (id: string) => {
    setOpen(false);
    scrollToSection(id);
  };

  const handlePrimary = () => {
    setOpen(false);
    setView("signup");
  };

  const handleSignIn = () => {
    setOpen(false);
    setView("login");
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "milele-glow border-b border-border/70 bg-background/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={scrollToTop}
          className="flex items-center rounded-md"
          aria-label="MILELE AI — back to top"
        >
          <MileleLogo />
        </button>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Primary"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNavClick(link.id)}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 md:gap-2">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignIn}
            className="hidden sm:inline-flex"
          >
            Sign in
          </Button>
          <Button
            size="sm"
            onClick={handlePrimary}
            className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Sparkles className="h-4 w-4" />
            Get Started
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80">
              <div className="px-4 pt-5">
                <SheetTitle asChild>
                  <span>
                    <MileleLogo />
                  </span>
                </SheetTitle>
              </div>
              <nav
                className="flex flex-col gap-1 px-2 pt-2"
                aria-label="Mobile primary"
              >
                {NAV_LINKS.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleNavClick(link.id)}
                    className="rounded-md px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    {link.label}
                  </button>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-2 p-4">
                <Button variant="outline" onClick={handleSignIn}>
                  Sign in
                </Button>
                <SheetClose asChild>
                  <Button
                    onClick={handlePrimary}
                    className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
                  >
                    Get Started
                  </Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
