"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/stores/app-store";
import { api, ApiError } from "@/lib/api-client";
import type { AuthUser } from "@/types";
import { COUNTRIES, searchCountries, countryMeta } from "@/lib/countries";
import { LANGUAGES } from "@/lib/languages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MileleLogo } from "@/components/milele-logo";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  Languages,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["welcome", "country", "language", "preferences", "done"] as const;
type Step = (typeof STEPS)[number];

export function Onboarding() {
  const { user, setUser } = useAppStore();
  const router = useRouter();
  const [step, setStep] = React.useState<Step>("welcome");
  const [country, setCountry] = React.useState<string>("");
  const [language, setLanguage] = React.useState<string>("en");
  const [responsePreference, setResponsePreference] = React.useState<"concise" | "balanced" | "detailed">("balanced");
  const [submitting, setSubmitting] = React.useState(false);

  const stepIndex = STEPS.indexOf(step);
  const next = () => setStep(STEPS[Math.min(stepIndex + 1, STEPS.length - 1)]);
  const back = () => setStep(STEPS[Math.max(stepIndex - 1, 0)]);

  async function finish() {
    setSubmitting(true);
    try {
      // Send undefined (not "") when nothing selected so the optional schema accepts it.
      // This lets "Skip for now" work from any step — even with no country chosen.
      const updated = await api.post<AuthUser>("/api/v1/onboarding", {
        country: country || undefined,
        language: language || undefined,
      });
      // also persist response preference (non-blocking)
      const withPrefs = await api
        .patch<AuthUser>("/api/v1/preferences", { responsePreference })
        .catch(() => updated);
      setUser(withPrefs);
      toast.success("You're all set. Welcome to MILELE AI.");
      router.refresh();
    } catch (e) {
      const err = e as ApiError;
      toast.error(err.message || "Could not save preferences.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <MileleLogo />
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {user?.name || user?.email}
            </span>
            <Button variant="ghost" size="sm" onClick={() => finish()}>
              Skip for now
            </Button>
          </div>
        </div>
      </header>

      {/* progress */}
      <div className="border-b bg-muted/30">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center gap-2">
            {STEPS.slice(0, 4).map((s, i) => (
              <React.Fragment key={s}>
                <div
                  className={cn(
                    "flex items-center gap-2 text-xs font-medium",
                    i <= stepIndex ? "text-brand-violet" : "text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 place-items-center rounded-full border",
                      i < stepIndex
                        ? "bg-brand-violet text-white border-brand-violet"
                        : i === stepIndex
                        ? "border-brand-violet text-brand-violet"
                        : "border-border text-muted-foreground"
                    )}
                  >
                    {i < stepIndex ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  <span className="hidden sm:inline capitalize">{s}</span>
                </div>
                {i < 3 && <div className="h-px w-4 sm:w-8 bg-border" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <main className="flex-1 grid place-items-center px-4 py-10">
        <div className="w-full max-w-xl">
          {step === "welcome" && <WelcomeStep onNext={next} name={user?.name} />}
          {step === "country" && (
            <CountryStep
              country={country}
              setCountry={setCountry}
              onNext={next}
              onBack={back}
            />
          )}
          {step === "language" && (
            <LanguageStep
              language={language}
              setLanguage={setLanguage}
              suggested={country ? countryMeta(country).suggestedLanguages : ["en"]}
              onNext={next}
              onBack={back}
            />
          )}
          {step === "preferences" && (
            <PreferencesStep
              responsePreference={responsePreference}
              setResponsePreference={setResponsePreference}
              onBack={back}
              onFinish={finish}
              submitting={submitting}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function StepShell({
  icon,
  title,
  desc,
  children,
  footer,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-card p-6 sm:p-8 milele-glow">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-violet/10 text-brand-violet border border-brand-violet/20">
        {icon}
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">{desc}</p>
      <div className="mt-6">{children}</div>
      <div className="mt-8 flex items-center justify-between gap-3">{footer}</div>
    </div>
  );
}

function WelcomeStep({ onNext, name }: { onNext: () => void; name?: string | null }) {
  return (
    <StepShell
      icon={<Sparkles className="h-6 w-6" />}
      title={`Welcome${name ? `, ${name}` : ""} to MILELE AI`}
      desc="Let's personalize your experience. This takes under a minute and you can change everything later in Settings."
      footer={
        <Button
          onClick={onNext}
          className="ml-auto bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
        >
          Get started <ArrowRight className="h-4 w-4" />
        </Button>
      }
    >
      <div className="space-y-3 text-sm text-muted-foreground">
        <p>We'll set up:</p>
        <ul className="space-y-2">
          {["Your country & regional preferences", "Your preferred language", "How you like AI responses"].map(
            (t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-brand-violet" /> {t}
              </li>
            )
          )}
        </ul>
      </div>
    </StepShell>
  );
}

function CountryStep({
  country,
  setCountry,
  onNext,
  onBack,
}: {
  country: string;
  setCountry: (c: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const [q, setQ] = React.useState("");
  const results = React.useMemo(() => searchCountries(q), [q]);
  return (
    <StepShell
      icon={<Globe className="h-6 w-6" />}
      title="Select your country"
      desc="This configures regional preferences, formatting and provider availability. No location permission required."
      footer={
        <>
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Button onClick={onNext} disabled={!country}>
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </>
      }
    >
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search countries..."
          className="pl-9"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <ScrollArea className="h-64 rounded-lg border">
        <div className="divide-y">
          {results.map((c) => (
            <button
              key={c.code}
              onClick={() => setCountry(c.code)}
              className={cn(
                "flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition hover:bg-accent",
                country === c.code && "bg-brand-violet/10"
              )}
            >
              <span className="text-xl">{c.flag}</span>
              <span className="flex-1">{c.name}</span>
              <span className="text-muted-foreground text-xs">{c.dialCode}</span>
              {country === c.code && <Check className="h-4 w-4 text-brand-violet" />}
            </button>
          ))}
          {results.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No countries match "{q}".
            </div>
          )}
        </div>
      </ScrollArea>
      <p className="mt-3 text-xs text-muted-foreground">
        {COUNTRIES.length} countries supported.
      </p>
    </StepShell>
  );
}

function LanguageStep({
  language,
  setLanguage,
  suggested,
  onNext,
  onBack,
}: {
  language: string;
  setLanguage: (l: string) => void;
  suggested: string[];
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <StepShell
      icon={<Languages className="h-6 w-6" />}
      title="Choose your language"
      desc="We'll use this for the interface and as a hint for AI responses."
      footer={
        <>
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Button onClick={onNext} disabled={!language}>
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </>
      }
    >
      {suggested.length > 0 && (
        <div className="mb-3">
          <p className="text-xs text-muted-foreground mb-2">Suggested for your region</p>
          <div className="flex flex-wrap gap-2">
            {suggested.map((code) => {
              const lang = LANGUAGES.find((l) => l.code === code);
              if (!lang) return null;
              return (
                <button
                  key={code}
                  onClick={() => setLanguage(code)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-sm transition",
                    language === code
                      ? "border-brand-violet bg-brand-violet/10 text-brand-violet"
                      : "hover:bg-accent"
                  )}
                >
                  {lang.nativeName}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <ScrollArea className="h-56 rounded-lg border">
        <div className="divide-y">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => setLanguage(l.code)}
              className={cn(
                "flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition hover:bg-accent",
                language === l.code && "bg-brand-violet/10"
              )}
            >
              <span>{l.nativeName}</span>
              <span className="text-muted-foreground text-xs">{l.name}</span>
            </button>
          ))}
        </div>
      </ScrollArea>
    </StepShell>
  );
}

function PreferencesStep({
  responsePreference,
  setResponsePreference,
  onBack,
  onFinish,
  submitting,
}: {
  responsePreference: "concise" | "balanced" | "detailed";
  setResponsePreference: (p: "concise" | "balanced" | "detailed") => void;
  onBack: () => void;
  onFinish: () => void;
  submitting: boolean;
}) {
  return (
    <StepShell
      icon={<Sparkles className="h-6 w-6" />}
      title="AI response preferences"
      desc="How would you like MILELE AI to answer by default? You can change this any time."
      footer={
        <>
          <Button variant="ghost" onClick={onBack} disabled={submitting}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Button
            onClick={onFinish}
            disabled={submitting}
            className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Finish setup
          </Button>
        </>
      }
    >
      <RadioGroup
        value={responsePreference}
        onValueChange={(v) => setResponsePreference(v as typeof responsePreference)}
        className="space-y-3"
      >
        {[
          { value: "concise", title: "Concise", desc: "Short, direct answers by default." },
          { value: "balanced", title: "Balanced", desc: "Clear and complete, never verbose." },
          { value: "detailed", title: "Detailed", desc: "Thorough, well-structured explanations." },
        ].map((opt) => (
          <Label
            key={opt.value}
            htmlFor={opt.value}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
              responsePreference === opt.value
                ? "border-brand-violet bg-brand-violet/5"
                : "hover:bg-accent"
            )}
          >
            <RadioGroupItem value={opt.value} id={opt.value} className="mt-1" />
            <div>
              <p className="font-medium">{opt.title}</p>
              <p className="text-sm text-muted-foreground">{opt.desc}</p>
            </div>
          </Label>
        ))}
      </RadioGroup>
    </StepShell>
  );
}
