import { useAppStore } from "@/stores/app-store";

/**
 * Smoothly scroll to a section anchor while syncing the marketing
 * scrollTarget in the global store so any listeners can react too.
 *
 * Anchors are decorated with `scroll-mt-24` so the sticky nav does
 * not cover the target heading.
 */
export function scrollToSection(id: string): void {
  try {
    useAppStore.getState().setScrollTarget(id);
  } catch {
    /* store not ready — non-fatal */
  }

  if (typeof document === "undefined") return;

  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
}

/** Scroll back to the very top of the marketing page. */
export function scrollToTop(): void {
  if (typeof window === "undefined") return;
  window.scrollTo({ top: 0, behavior: "smooth" });
}
