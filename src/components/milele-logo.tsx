import { cn } from "@/lib/utils";

export function MileleLogo({
  className,
  withWordmark = true,
}: {
  className?: string;
  withWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span className="relative grid place-items-center">
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className="h-8 w-8"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="milele-grad" x1="0" y1="0" x2="48" y2="48">
              <stop offset="0%" stopColor="oklch(0.64 0.22 285)" />
              <stop offset="55%" stopColor="oklch(0.55 0.2 272)" />
              <stop offset="100%" stopColor="oklch(0.74 0.15 180)" />
            </linearGradient>
          </defs>
          <rect
            x="3"
            y="3"
            width="42"
            height="42"
            rx="13"
            stroke="url(#milele-grad)"
            strokeWidth="2.2"
          />
          {/* abstract orbit + core — "intelligence, everywhere" */}
          <circle cx="24" cy="24" r="3.4" fill="url(#milele-grad)" />
          <ellipse
            cx="24"
            cy="24"
            rx="14.5"
            ry="6.2"
            stroke="url(#milele-grad)"
            strokeWidth="1.8"
            opacity="0.85"
            transform="rotate(38 24 24)"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="14.5"
            ry="6.2"
            stroke="url(#milele-grad)"
            strokeWidth="1.8"
            opacity="0.55"
            transform="rotate(-38 24 24)"
          />
        </svg>
      </span>
      {withWordmark && (
        <span className="text-[1.05rem] font-semibold tracking-tight">
          MILELE<span className="text-brand-violet"> AI</span>
        </span>
      )}
    </span>
  );
}
