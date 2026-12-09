import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  FileText,
  Quote,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

function PageChip({ page }: { page: number }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-md border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[0.625rem] font-medium text-muted-foreground">
      p.&nbsp;{page}
    </span>
  );
}

/**
 * A real, static rendering of the product's output — used as the hero visual
 * instead of an abstract illustration, so visitors see exactly what they get.
 */
export function HeroPreview() {
  return (
    <div className="relative min-w-0">
      <div
        aria-hidden="true"
        className="absolute -inset-x-6 -top-8 bottom-10 rounded-[2rem] bg-gradient-to-b from-primary/10 via-transparent to-transparent blur-2xl"
      />

      <div className="relative rounded-2xl border border-border/80 bg-card shadow-lifted">
        {/* Document header */}
        <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3.5 sm:px-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <FileText className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.8125rem] font-semibold">
              Merit Scholarship 2026 — Guidelines.pdf
            </p>
            <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">
              6 pages · 41,208 characters · analyzed in 9.4s
            </p>
          </div>
          <Badge variant="success" className="hidden shrink-0 sm:inline-flex">
            <BadgeCheck className="size-3" aria-hidden="true" />
            High confidence
          </Badge>
        </div>

        {/* Extracted fields */}
        <div className="divide-y divide-border/60">
          <div className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Deadline
              </p>
              <p className="mt-1 text-[0.8125rem] font-medium">
                15 March 2026, 23:59 GMT+7
              </p>
              <p className="mt-1 flex items-start gap-1.5 text-[0.6875rem] leading-relaxed text-muted-foreground">
                <Quote className="mt-px size-3 shrink-0 opacity-60" aria-hidden="true" />
                <span className="truncate">
                  “Applications close on 15 March 2026 at 23:59 (GMT+7).”
                </span>
              </p>
            </div>
            <PageChip page={2} />
          </div>

          <div className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Eligibility
              </p>
              <ul className="mt-1 space-y-1 text-[0.8125rem]">
                <li className="flex items-center gap-2">
                  <span className="size-1 shrink-0 rounded-full bg-primary" />
                  Enrolled full-time in an accredited programme
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-1 shrink-0 rounded-full bg-primary" />
                  Minimum GPA of 3.50 / 4.00
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-1 shrink-0 rounded-full bg-primary" />
                  Household income below the stated threshold
                </li>
              </ul>
            </div>
            <PageChip page={2} />
          </div>

          <div className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
            <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Required documents
              </p>
              <p className="mt-1 text-[0.8125rem]">
                4 items — transcript, income statement, recommendation letter,
                English proficiency
              </p>
            </div>
            <PageChip page={3} />
          </div>
        </div>

        {/* Chat sample */}
        <div className="space-y-2.5 border-t border-border/70 bg-muted/30 px-4 py-4 sm:px-5">
          <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-secondary px-3.5 py-2 text-[0.8125rem] text-secondary-foreground">
            Do I need an English proficiency test?
          </div>
          <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-md border border-border/70 bg-card px-3.5 py-2.5 text-[0.8125rem] leading-relaxed shadow-sm">
            Yes. Applicants whose degree was taught in a language other than
            English must submit IELTS 6.5 or TOEFL iBT 90.
            <span className="ml-1.5 inline-flex items-center rounded-md border border-border bg-muted/70 px-1.5 py-0.5 align-middle font-mono text-[0.625rem] text-muted-foreground">
              p.&nbsp;4
            </span>
          </div>
        </div>

        {/* Grounding footer */}
        <div className="flex items-start gap-2.5 border-t border-border/70 px-4 py-3 sm:px-5">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
          <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
            <span className="font-semibold uppercase tracking-[0.08em] text-foreground/80">
              Grounded answers
            </span>{" "}
            — every claim carries a page reference. If the document is silent, the answer says so.
          </p>
        </div>
      </div>
    </div>
  );
}
