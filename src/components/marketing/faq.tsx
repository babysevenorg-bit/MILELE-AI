"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionHeading } from "./section-heading";

const FAQ_ITEMS: { q: string; a: React.ReactNode }[] = [
  {
    q: "What is MILELE AI?",
    a: (
      <p>
        MILELE AI is a cloud-first AI workspace for chatting, creating, and
        exploring with multiple model providers. The tagline says it best:
        Intelligence Without Boundaries. Today it runs as a web app powered
        by cloud AI; MILELE mobile will extend that experience with
        on-device, offline-capable intelligence.
      </p>
    ),
  },
  {
    q: "Is my data private?",
    a: (
      <p>
        Yes. Your credentials are encrypted and hashed at rest. Session
        tokens are hashed and rotated. Conversation ownership is enforced
        per-user at the data layer. You can export your data and delete
        conversations or your full account at any time.
      </p>
    ),
  },
  {
    q: "Which AI providers are supported?",
    a: (
      <p>
        MILELE Cloud is the default provider and is available now. NVIDIA AI
        and OpenRouter activate when you set the corresponding{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
          NVIDIA_API_KEY
        </code>{" "}
        or{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
          OPENROUTER_API_KEY
        </code>
        . OpenAI and Google Gemini integrations are on the roadmap.
      </p>
    ),
  },
  {
    q: "Can I use AI offline?",
    a: (
      <p>
        On the web, no — MILELE AI on the browser always uses cloud
        intelligence. Offline and on-device AI is a MILELE mobile capability,
        currently in development. With MILELE mobile you will be able to
        download models and run conversations entirely on-device, with no
        signal required. Your conversations sync back to your account when
        you reconnect.
      </p>
    ),
  },
  {
    q: "Is it free?",
    a: (
      <p>
        MILELE AI is free-first, and the initial release has no ads. Paid
        tiers may arrive later, but the core experience remains accessible.
      </p>
    ),
  },
  {
    q: "Will my account work on mobile?",
    a: (
      <p>
        Yes. One account, one identity. The same credentials you use on the
        web will work in MILELE mobile, with your conversations, preferences,
        and usage history following you across devices.
      </p>
    ),
  },
];

export function Faq() {
  return (
    <section
      id="faq"
      className="scroll-mt-24 border-t border-border/60 bg-muted/20 py-20 md:py-28"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="FAQ"
          title={
            <>
              Questions, <span className="milele-gradient-text">answered.</span>
            </>
          }
          description="The essentials on privacy, providers, offline AI, and how MILELE AI fits into your workflow."
        />

        <Accordion type="single" collapsible className="mt-10">
          {FAQ_ITEMS.map((item, i) => (
            <AccordionItem
              key={item.q}
              value={`faq-${i}`}
              className="rounded-lg border bg-card px-5 mb-3 last:mb-0"
            >
              <AccordionTrigger className="text-left text-base font-medium text-foreground hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
