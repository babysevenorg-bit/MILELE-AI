import { Cpu, HardDrive, Smartphone, Download } from "lucide-react";
import { SectionHeading } from "./section-heading";

export function LocalModels() {
  return (
    <section id="models" className="scroll-mt-24 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="On-device · Mobile"
              title={
                <>
                  Local models,
                  <br className="hidden sm:block" />{" "}
                  <span className="milele-gradient-text">
                    on your terms.
                  </span>
                </>
              }
              description="MILELE mobile will support downloadable models you can run on-device — no cloud roundtrip, no signal required. We are building toward a Hugging Face model catalog integration so you can browse, pick, and download models that fit your device."
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <BulletCard
                icon={<HardDrive className="h-4 w-4" />}
                title="Downloadable models"
                body="Pick the model size that fits your device. Download once, run anytime — even offline."
              />
              <BulletCard
                icon={<Cpu className="h-4 w-4" />}
                title="On-device inference"
                body="Run inference locally on MILELE mobile. The web app always uses cloud AI."
              />
              <BulletCard
                icon={<Download className="h-4 w-4" />}
                title="Model catalog (planned)"
                body="Browse Hugging Face-hosted models with capabilities, size, and license metadata."
              />
              <BulletCard
                icon={<Smartphone className="h-4 w-4" />}
                title="Mobile-first"
                body="On-device AI is a MILELE mobile capability. Conversations sync back to your account."
              />
            </div>
          </div>

          {/* Visual mock of a model download card */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="milele-aurora absolute inset-0 -z-10 rounded-3xl opacity-60"
            />
            <div className="milele-glow rounded-2xl border bg-card p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Smartphone className="h-3.5 w-3.5 text-brand-teal" />
                  MILELE Mobile · Model library
                </div>
                <span className="rounded-full border border-brand-teal/30 bg-brand-teal/10 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-brand-teal">
                  In development
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <ModelRow
                  name="milele-mini-1b"
                  size="812 MB"
                  state="installed"
                />
                <ModelRow
                  name="milele-mid-3b"
                  size="1.9 GB"
                  state="downloading"
                  progress={62}
                />
                <ModelRow
                  name="milele-large-7b"
                  size="4.1 GB"
                  state="available"
                />
                <ModelRow
                  name="huggingface:qwen2.5-1.5b"
                  size="0.9 GB"
                  state="available"
                  catalog
                />
              </div>

              <p className="mt-5 text-[0.7rem] leading-relaxed text-muted-foreground">
                Illustrative preview. Model availability and sizes are
                subject to change. On-device AI requires MILELE mobile — the
                web app runs cloud AI only.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BulletCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 transition hover:border-brand-teal/40 hover:shadow-md">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-md bg-brand-teal/10 text-brand-teal">
          {icon}
        </span>
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
        {body}
      </p>
    </div>
  );
}

function ModelRow({
  name,
  size,
  state,
  progress,
  catalog,
}: {
  name: string;
  size: string;
  state: "installed" | "downloading" | "available";
  progress?: number;
  catalog?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="h-3.5 w-3.5 text-brand-teal" />
          <span className="font-mono text-xs text-foreground">{name}</span>
          {catalog ? (
            <span className="rounded border border-border px-1.5 py-0.5 text-[0.6rem] uppercase tracking-wider text-muted-foreground">
              HF catalog
            </span>
          ) : null}
        </div>
        <span className="text-[0.7rem] text-muted-foreground">{size}</span>
      </div>

      <div className="mt-2">
        {state === "installed" ? (
          <span className="inline-flex items-center gap-1 text-[0.7rem] font-medium text-brand-teal">
            Installed · ready offline
          </span>
        ) : state === "downloading" ? (
          <div className="space-y-1">
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-brand-teal"
                style={{ width: `${progress ?? 0}%` }}
              />
            </div>
            <span className="text-[0.65rem] text-muted-foreground">
              Downloading · {progress ?? 0}%
            </span>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground">
            Tap to download · Wi-Fi recommended
          </span>
        )}
      </div>
    </div>
  );
}
