import {
  Accessibility,
  Eye,
  Keyboard,
  Lock,
  ShieldCheck,
  KeyRound,
  Download,
  Trash2,
  UserCog,
} from "lucide-react";
import { SectionHeading } from "./section-heading";

const PRIVACY_POINTS = [
  {
    icon: <Lock className="h-4 w-4" />,
    title: "Encrypted credentials",
    body: "Passwords are never stored in plaintext. We hash credentials with industry-standard algorithms before they ever touch the database.",
  },
  {
    icon: <KeyRound className="h-4 w-4" />,
    title: "Server-side session tokens",
    body: "Session tokens are hashed at rest and rotated on a regular cadence. Tokens never travel in URLs.",
  },
  {
    icon: <UserCog className="h-4 w-4" />,
    title: "Per-user ownership",
    body: "Conversation ownership is enforced per-user at the data layer. You only ever see what is yours.",
  },
  {
    icon: <Download className="h-4 w-4" />,
    title: "Export your data",
    body: "Export your conversations and account data any time, in a portable format.",
  },
  {
    icon: <Trash2 className="h-4 w-4" />,
    title: "Deletion on your terms",
    body: "Delete individual conversations or your entire account. Removal is final and propagated across our stores.",
  },
];

const ACCESSIBILITY_POINTS = [
  {
    icon: <Keyboard className="h-4 w-4" />,
    title: "Keyboard navigation",
    body: "Every interaction is reachable with the keyboard. Focus rings are always visible and follow a logical order.",
  },
  {
    icon: <Accessibility className="h-4 w-4" />,
    title: "Semantic HTML",
    body: "Landmarks, headings, and ARIA where needed. Screen readers get a clean, structured map of every page.",
  },
  {
    icon: <Eye className="h-4 w-4" />,
    title: "Screen-reader labels",
    body: "Icon-only controls ship with descriptive labels and announcements for state changes.",
  },
  {
    icon: <ShieldCheck className="h-4 w-4" />,
    title: "Reduced-motion support",
    body: "We honor prefers-reduced-motion. Animations and transitions gracefully step aside when requested.",
  },
  {
    icon: <ShieldCheck className="h-4 w-4" />,
    title: "High-contrast theme",
    body: "A dedicated dark theme with tuned contrast keeps text legible across lighting conditions.",
  },
];

export function PrivacyAccessibility() {
  return (
    <section
      id="privacy"
      className="scroll-mt-24 border-y border-border/60 bg-muted/20 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Privacy & accessibility"
          title={
            <>
              Built private by default,{" "}
              <span className="milele-gradient-text">
                usable by everyone.
              </span>
            </>
          }
          description="Your conversations are yours. Your account is yours. And the interface is engineered to work for keyboard, screen-reader, and reduced-motion users from day one."
        />

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ColumnCard
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Privacy"
            subtitle="Your data, encrypted and yours"
            points={PRIVACY_POINTS}
            tone="violet"
          />
          <ColumnCard
            icon={<Accessibility className="h-5 w-5" />}
            title="Accessibility"
            subtitle="Engineered for all input methods"
            points={ACCESSIBILITY_POINTS}
            tone="teal"
          />
        </div>
      </div>
    </section>
  );
}

type Point = { icon: React.ReactNode; title: string; body: string };

function ColumnCard({
  icon,
  title,
  subtitle,
  points,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  points: Point[];
  tone: "violet" | "teal";
}) {
  const accent =
    tone === "violet"
      ? "bg-brand-violet/10 text-brand-violet"
      : "bg-brand-teal/10 text-brand-teal";

  return (
    <article className="rounded-xl border bg-card p-6 md:p-8">
      <div className="flex items-center gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-lg ${accent}`}>
          {icon}
        </span>
        <div>
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      <ul className="mt-6 space-y-4">
        {points.map((p) => (
          <li key={p.title} className="flex items-start gap-3">
            <span
              className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${accent}`}
            >
              {p.icon}
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">{p.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                {p.body}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}
