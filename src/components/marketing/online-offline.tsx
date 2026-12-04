import { Cloud, Smartphone } from "lucide-react";
import { SectionHeading } from "./section-heading";

export function OnlineOffline() {
  return (
    <section className="scroll-mt-24 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title={
            <>
              Cloud intelligence today.
              <br className="hidden sm:block" />{" "}
              <span className="milele-gradient-text">
                On-device tomorrow.
              </span>
            </>
          }
          description="MILELE AI runs in the cloud today, in your browser. Downloadable local models and offline conversations are coming to MILELE mobile — same identity, same conversations."
        />

        <div className="mx-auto mt-14 grid max-w-5xl gap-6 sm:grid-cols-2">
          <article className="group rounded-xl border bg-card p-6 transition hover:border-brand-violet/40 hover:shadow-lg md:p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand-violet/10 text-brand-violet">
                <Cloud className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Online
                </p>
                <h3 className="text-lg font-semibold text-foreground">
                  Cloud AI
                </h3>
              </div>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
              Always-on cloud intelligence in your browser. Multiple
              providers, streaming responses, and zero local setup. This is
              what powers MILELE AI on the web today.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-foreground/80">
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-violet" />
                Streaming chat with low latency
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-violet" />
                Modular provider routing
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-violet" />
                Conversation history synced to your account
              </li>
            </ul>
          </article>

          <article className="group rounded-xl border bg-card p-6 transition hover:border-brand-teal/40 hover:shadow-lg md:p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand-teal/10 text-brand-teal">
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Mobile · In development
                </p>
                <h3 className="text-lg font-semibold text-foreground">
                  On-Device AI
                </h3>
              </div>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
              Downloadable models and offline conversations through MILELE
              mobile. Your data stays on your device when you choose to run
              locally. On-device AI is a mobile capability — the web app
              always runs in the cloud.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-foreground/80">
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-teal" />
                Download models once, chat anywhere
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-teal" />
                Offline conversations, no signal required
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-teal" />
                Same account across web and mobile
              </li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
