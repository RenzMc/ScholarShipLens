import { cn } from "@/lib/utils";

/**
 * Scholarship Lens mark: a lens aperture built from three arcs, with a single
 * gold highlight representing the "insight" the product produces.
 */
export function LensMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      <rect width="32" height="32" rx="9" fill="hsl(var(--secondary))" />
      <circle
        cx="15"
        cy="15"
        r="7.25"
        stroke="hsl(var(--secondary-foreground))"
        strokeWidth="1.75"
        opacity="0.92"
      />
      <circle
        cx="15"
        cy="15"
        r="3.1"
        stroke="hsl(var(--secondary-foreground))"
        strokeWidth="1.4"
        opacity="0.55"
      />
      <path
        d="M20.4 20.4 L25 25"
        stroke="hsl(var(--secondary-foreground))"
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity="0.92"
      />
      <circle cx="12.6" cy="12.4" r="1.5" fill="hsl(var(--accent))" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LensMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.0625rem] font-normal tracking-tight">
          Scholarship Lens
        </span>
        <span className="mt-1 text-[0.625rem] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Evidence-first analysis
        </span>
      </span>
    </span>
  );
}
