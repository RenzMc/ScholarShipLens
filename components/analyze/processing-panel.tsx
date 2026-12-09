"use client";

import * as React from "react";
import { Check, FileSearch, Loader2, ScanText, ShieldCheck, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn, formatBytes } from "@/lib/utils";

const STEPS = [
  { label: "Uploading the PDF", detail: "Sent over HTTPS, kept in memory only.", icon: FileSearch },
  { label: "Extracting page text", detail: "Reading every page and keeping page numbers.", icon: ScanText },
  { label: "Building the brief", detail: "Gemini Flash maps the document into seven sections.", icon: Sparkles },
  { label: "Checking the evidence", detail: "Verifying page references and flagging gaps.", icon: ShieldCheck },
] as const;

const STEP_MS = 2400;

export function ProcessingPanel({ fileName, fileSize }: { fileName: string; fileSize: number }) {
  const [stepIndex, setStepIndex] = React.useState(0);
  const [progress, setProgress] = React.useState(6);

  React.useEffect(() => {
    const stepTimer = window.setInterval(() => {
      setStepIndex((current) => (current < STEPS.length - 1 ? current + 1 : current));
    }, STEP_MS);

    const progressTimer = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 92) return current;
        const remaining = 92 - current;
        return current + Math.max(1, Math.round(remaining * 0.12));
      });
    }, 420);

    return () => {
      window.clearInterval(stepTimer);
      window.clearInterval(progressTimer);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-lifted sm:p-8">
        <div className="flex items-center gap-3">
          <span className="relative flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Loader2 aria-hidden="true" className="size-5 animate-spin" />
          </span>
          <div className="min-w-0">
            <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Analyzing
            </p>
            <p className="truncate text-sm font-semibold">{fileName}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(fileSize)}</p>
          </div>
        </div>

        <Progress
          value={progress}
          aria-label="Analysis progress"
          className="mt-6 h-1.5 bg-muted"
        />

        <ol className="mt-6 space-y-4" aria-live="polite">
          {STEPS.map((step, index) => {
            const done = index < stepIndex;
            const active = index === stepIndex;
            const Icon = step.icon;

            return (
              <li key={step.label} className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border transition-colors",
                    done && "border-success/30 bg-success-soft text-success",
                    active && "border-primary/30 bg-primary-soft text-primary",
                    !done && !active && "border-border bg-muted text-muted-foreground",
                  )}
                >
                  {done ? (
                    <Check aria-hidden="true" className="size-4" />
                  ) : (
                    <Icon aria-hidden="true" className={cn("size-3.5", active && "animate-pulse-soft")} />
                  )}
                </span>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-sm font-medium",
                      !done && !active && "text-muted-foreground",
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {step.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <p className="mt-6 rounded-xl bg-muted/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          This usually takes 10–30 seconds. Please keep this tab open — the document is not stored
          anywhere, so a refresh means uploading it again.
        </p>
      </div>
    </div>
  );
}
