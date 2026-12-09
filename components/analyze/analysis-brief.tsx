"use client";

import * as React from "react";
import {
  AlertTriangle,

  CalendarClock,
  CheckCircle2,
  FileText,
  FolderCheck,
  Gift,
  GraduationCap,
  Info,
  ListOrdered,
  MessageSquareText,
  Quote,
  ShieldCheck,

  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ANALYSIS_SECTIONS, NOT_SPECIFIED, type Analysis, type AnalyzeResponse, type EvidenceItem } from "@/lib/types";
import { cn, formatBytes, formatDuration } from "@/lib/utils";

const SECTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  eligibility: UserCheck,
  academicRequirements: GraduationCap,
  requiredDocuments: FolderCheck,
  benefits: Gift,
  applicationSteps: ListOrdered,
  keyDates: CalendarClock,
  importantNotes: AlertTriangle,
};

const CONFIDENCE_COPY: Record<Analysis["confidence"], { label: string; variant: "success" | "accent" | "neutral"; note: string }> = {
  high: {
    label: "High confidence",
    variant: "success",
    note: "The document states these details explicitly and clearly.",
  },
  medium: {
    label: "Medium confidence",
    variant: "accent",
    note: "Most details are explicit, but some sections were thin or ambiguous.",
  },
  low: {
    label: "Low confidence",
    variant: "neutral",
    note: "The document was hard to read. Verify anything important before applying.",
  },
};

interface AnalysisBriefProps {
  data: AnalyzeResponse;
  onAsk: (question: string) => void;
}

export function AnalysisBrief({ data, onAsk }: AnalysisBriefProps) {
  const { document, analysis, meta } = data;
  const [source, setSource] = React.useState<{ page: number; quote: string | null } | null>(null);
  const confidence = CONFIDENCE_COPY[analysis.confidence];
  const pageIndex = React.useMemo(
    () => new Map(document.pages.map((page) => [page.page, page.text])),
    [document.pages],
  );

  const filledSections = ANALYSIS_SECTIONS.filter(
    (section) => (analysis[section.key] as EvidenceItem[]).length > 0,
  ).length;

  return (
    <div className="space-y-5">
      {/* Document header ------------------------------------------------ */}
      <section className="relative overflow-hidden rounded-3xl border border-border/80 bg-card shadow-soft">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-32 bg-lens-glow opacity-80" />
        <div className="relative p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">
              <CheckCircle2 aria-hidden="true" className="size-3" />
              Analysis complete
            </Badge>
            <Badge variant={confidence.variant}>{confidence.label}</Badge>
            <Badge variant="outline">
              {filledSections}/{ANALYSIS_SECTIONS.length} sections found
            </Badge>
          </div>

          <h1 className="mt-4 font-display text-3xl leading-[1.1] tracking-tight sm:text-4xl">
            {analysis.scholarshipName}
          </h1>
          <p className="mt-2 text-sm font-medium text-muted-foreground">
            {analysis.provider}
          </p>

          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-foreground/90">
            {analysis.overview}
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <div className="flex-1 rounded-2xl border border-accent/25 bg-accent-soft/70 p-4">
              <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-accent">
                Deadline
              </p>
              <p className="mt-1 text-base font-semibold leading-snug text-foreground">
                {analysis.deadline}
              </p>
            </div>
            <div className="flex-1 rounded-2xl border border-border/80 bg-muted/40 p-4">
              <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Source document
              </p>
              <p className="mt-1 truncate text-sm font-semibold" title={document.fileName}>
                {document.fileName}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {document.pageCount} {document.pageCount === 1 ? "page" : "pages"} ·{" "}
                {formatBytes(document.fileSize)}
                {document.truncated ? " · first pages only" : ""}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground/80">{confidence.note}</span>{" "}
              Analyzed with {meta.model} in {formatDuration(meta.durationMs)}.
            </p>
            <div className="flex shrink-0 gap-2">
              <Button
                size="sm"
                onClick={() => onAsk("What should I prepare first to apply?")}
              >
                <MessageSquareText aria-hidden="true" />
                Ask a question
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Missing information -------------------------------------------- */}
      {analysis.missingInformation.length > 0 ? (
        <section className="rounded-2xl border border-accent/25 bg-accent-soft/50 p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-accent shadow-soft">
              <Info aria-hidden="true" className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold">Not in this document</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                These details were not stated, so we did not guess. Check the official
                announcement or contact the provider directly.
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {analysis.missingInformation.map((item) => (
                  <li key={item}>
                    <Badge variant="outline" className="bg-card/70 normal-case tracking-normal">
                      {item}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {/* Sections ------------------------------------------------------- */}
      <div className="grid gap-4 lg:grid-cols-2">
        {ANALYSIS_SECTIONS.map((section) => {
          const items = analysis[section.key] as EvidenceItem[];
          const Icon = SECTION_ICONS[section.key] ?? FileText;
          const numbered = section.key === "applicationSteps";

          return (
            <section
              key={section.key}
              className={cn(
                "flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-soft",
                items.length === 0 && "bg-card/60",
              )}
            >
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold tracking-tight">{section.title}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {section.description}
                  </p>
                </div>
                <span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 text-2xs font-semibold tabular-nums text-muted-foreground">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-3 text-sm italic text-muted-foreground">
                  {NOT_SPECIFIED}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {items.map((item, index) => (
                    <li key={`${section.key}-${index}`} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-2xs font-semibold tabular-nums",
                          numbered
                            ? "bg-secondary text-secondary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {numbered ? index + 1 : "•"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm leading-relaxed">{item.text}</p>
                        {item.quote && !isRedundantQuote(item.quote, item.text) ? (
                          <blockquote className="mt-1.5 border-l-2 border-primary/25 pl-2.5 text-xs italic leading-relaxed text-muted-foreground">
                            <Quote aria-hidden="true" className="mr-1 inline size-3 -translate-y-px" />
                            {item.quote}
                          </blockquote>
                        ) : null}
                        {item.page ? (
                          <button
                            type="button"
                            onClick={() => setSource({ page: item.page!, quote: item.quote ?? null })}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-[0.06em] text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary"
                          >
                            <FileText aria-hidden="true" className="size-3" />
                            Page {item.page}
                          </button>
                        ) : (
                          <span className="mt-1.5 inline-block text-2xs uppercase tracking-[0.06em] text-muted-foreground/70">
                            No page reference
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <p className="flex items-start gap-2 rounded-2xl border border-border/70 bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
        <span>
          Every line above comes from your PDF. Where the document was silent, the field says
          &ldquo;{NOT_SPECIFIED}&rdquo; instead of filling the gap. Always confirm the deadline and
          submission rules with the official provider before you apply.
        </span>
      </p>

      <SourcePageDialog
        source={source}
        onClose={() => setSource(null)}
        pageText={source ? pageIndex.get(source.page) ?? "" : ""}
        fileName={document.fileName}
      />
    </div>
  );
}

/** A quote that only restates the item adds noise, so we hide it. */
function isRedundantQuote(quote: string, text: string): boolean {
  const normalise = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const q = normalise(quote);
  const t = normalise(text);
  if (!q || !t) return false;
  return q === t || t.includes(q) || q.includes(t);
}

function SourcePageDialog({
  source,
  pageText,
  fileName,
  onClose,
}: {
  source: { page: number; quote: string | null } | null;
  pageText: string;
  fileName: string;
  onClose: () => void;
}) {
  const segments = React.useMemo(() => {
    if (!source?.quote) return [{ text: pageText, match: false }];
    const index = pageText.toLowerCase().indexOf(source.quote.toLowerCase());
    if (index === -1) return [{ text: pageText, match: false }];
    return [
      { text: pageText.slice(0, index), match: false },
      { text: pageText.slice(index, index + source.quote.length), match: true },
      { text: pageText.slice(index + source.quote.length), match: false },
    ].filter((segment) => segment.text.length > 0);
  }, [pageText, source]);

  return (
    <Dialog open={source !== null} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Source · page {source?.page ?? 1}
          </p>
          <DialogTitle className="font-display text-2xl">
            What the document actually says
          </DialogTitle>
          <DialogDescription className="truncate">
            Extracted text from {fileName}. Formatting may differ from the original PDF.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-border/70 bg-muted/30 p-5 sm:p-6">
          {pageText ? (
            <p className="whitespace-pre-wrap font-mono text-[0.8125rem] leading-relaxed text-foreground/90">
              {segments.map((segment, index) =>
                segment.match ? (
                  <mark
                    key={index}
                    className="rounded bg-accent/20 px-0.5 text-foreground decoration-accent/60 decoration-2"
                  >
                    {segment.text}
                  </mark>
                ) : (
                  <React.Fragment key={index}>{segment.text}</React.Fragment>
                ),
              )}
            </p>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              This page could not be displayed. It may be an image-only page.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
