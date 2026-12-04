import {
  MessageSquare,
  History,
  Boxes,
  Route,
  Gauge,
  Users,
} from "lucide-react";
import { SectionHeading } from "./section-heading";

const FEATURES = [
  {
    icon: <MessageSquare className="h-5 w-5" />,
    title: "Streaming AI chat",
    body: "Token-by-token streaming responses with low latency, so answers land as they're generated.",
  },
  {
    icon: <History className="h-5 w-5" />,
    title: "Conversation history & sync",
    body: "Every conversation is saved to your account and synced across sessions. Resume any thread, any time.",
  },
  {
    icon: <Boxes className="h-5 w-5" />,
    title: "Model discovery",
    body: "Browse available models per provider with capabilities, context windows, and recommended use cases.",
  },
  {
    icon: <Route className="h-5 w-5" />,
    title: "Multi-provider routing",
    body: "Send each conversation to the right provider. MILELE Cloud by default, NVIDIA AI or OpenRouter when configured.",
  },
  {
    icon: <Gauge className="h-5 w-5" />,
    title: "Usage insights",
    body: "Track your usage per provider and per model. Transparent counts, no surprise bills.",
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: "Cross-device account",
    body: "One identity across web and mobile. Sign in once and pick up where you left off on any device.",
  },
];

export function FeatureShowcase() {
  return (
    <section id="about" className="scroll-mt-24 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Feature showcase"
          title={
            <>
              Everything you need,{" "}
              <span className="milele-gradient-text">nothing in the way.</span>
            </>
          }
          description="The core MILELE AI experience — six capabilities that make daily work with AI feel effortless, on web today and mobile soon."
        />

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="group rounded-xl border bg-card p-6 transition hover:border-brand-violet/40 hover:shadow-lg"
            >
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand-violet/10 text-brand-violet transition group-hover:bg-brand-violet/20">
                {f.icon}
              </span>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {f.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
