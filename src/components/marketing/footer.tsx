"use client";

import { MileleLogo } from "@/components/milele-logo";
import { scrollToSection, scrollToTop } from "./scroll-utils";

type FooterColumn = {
  title: string;
  links: { label: string; id: string }[];
};

const COLUMNS: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Features", id: "features" },
      { label: "Models", id: "models" },
      { label: "About", id: "about" },
      { label: "FAQ", id: "faq" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", id: "about" },
      { label: "Privacy", id: "privacy" },
      { label: "FAQ", id: "faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", id: "privacy" },
      { label: "FAQ", id: "faq" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Features", id: "features" },
      { label: "Models", id: "models" },
      { label: "FAQ", id: "faq" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/70 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <button
              type="button"
              onClick={scrollToTop}
              className="flex items-center rounded-md"
              aria-label="MILELE AI — back to top"
            >
              <MileleLogo />
            </button>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Intelligence Without Boundaries. Cloud AI on the web today,
              with on-device intelligence coming to MILELE mobile.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-brand-teal/30 bg-brand-teal/5 px-3 py-1 text-xs font-medium text-brand-teal">
              Built cloud-first. Mobile-native ready.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={`${col.title}-${link.id}-${link.label}`}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(link.id)}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border/60 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            &copy; 2025 MILELE AI. Intelligence Without Boundaries.
          </p>
          <p className="text-xs text-muted-foreground">
            One account. Web today. Mobile next.
          </p>
        </div>
      </div>
    </footer>
  );
}
