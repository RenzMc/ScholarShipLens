"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Loader2,
  Lock,
  ScanLine,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_FILE_BYTES, MAX_PAGES } from "@/lib/types";
import { cn, formatBytes } from "@/lib/utils";

export interface UploadError {
  message: string;
  hint?: string;
  code?: string;
}

interface DropzoneProps {
  file: File | null;
  onFileSelected: (file: File | null) => void;
  onAnalyze: () => void;
  onClearError: () => void;
  error: UploadError | null;
  busy: boolean;
}

export function Dropzone({
  file,
  onFileSelected,
  onAnalyze,
  onClearError,
  error,
  busy,
}: DropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [localError, setLocalError] = React.useState<UploadError | null>(null);
  const dragDepth = React.useRef(0);

  const accept = React.useCallback(
    (candidate: File | null) => {
      setLocalError(null);
      onClearError();
      if (!candidate) return;

      const isPdf =
        candidate.type === "application/pdf" || candidate.name.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        setLocalError({
          code: "UNSUPPORTED_TYPE",
          message: `“${candidate.name}” is not a PDF file.`,
          hint: "Export or save your scholarship document as a PDF, then upload it again.",
        });
        return;
      }

      if (candidate.size === 0) {
        setLocalError({
          code: "PDF_CORRUPTED",
          message: `“${candidate.name}” is empty.`,
          hint: "The file may not have finished downloading. Try saving it again.",
        });
        return;
      }

      if (candidate.size > MAX_FILE_BYTES) {
        setLocalError({
          code: "FILE_TOO_LARGE",
          message: `“${candidate.name}” is ${formatBytes(candidate.size)} — over the ${formatBytes(MAX_FILE_BYTES)} limit.`,
          hint: "Compress the PDF (most PDF readers can export a smaller copy) or upload only the pages that matter.",
        });
        return;
      }

      onFileSelected(candidate);
    },
    [onClearError, onFileSelected],
  );

  const activeError = error ?? localError;

  return (
    <div className="w-full">
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          dragDepth.current -= 1;
          if (dragDepth.current <= 0) {
            dragDepth.current = 0;
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (busy) return;
          accept(event.dataTransfer.files?.[0] ?? null);
        }}
        className={cn(
          "relative overflow-hidden rounded-3xl border-2 border-dashed bg-card/80 p-6 transition-colors duration-200 sm:p-10",
          dragging ? "border-primary bg-primary-soft/60" : "border-border hover:border-primary/40",
          busy && "pointer-events-none opacity-70",
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-lens-glow opacity-70"
        />

        {file ? (
          <div className="relative flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <FileText aria-hidden="true" className="size-7" />
            </div>
            <p className="mt-4 text-2xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Ready to analyze
            </p>
            <p className="mt-1 max-w-full break-words text-lg font-semibold tracking-tight">
              {file.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatBytes(file.size)} · PDF document
            </p>

            <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button size="lg" onClick={onAnalyze} disabled={busy} className="w-full sm:w-auto">
                {busy ? (
                  <>
                    <Loader2 aria-hidden="true" className="animate-spin" />
                    Reading your document…
                  </>
                ) : (
                  <>
                    <ScanLine aria-hidden="true" />
                    Analyze document
                    <ArrowRight aria-hidden="true" />
                  </>
                )}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  onFileSelected(null);
                  setLocalError(null);
                  onClearError();
                  if (inputRef.current) inputRef.current.value = "";
                }}
                disabled={busy}
                className="w-full sm:w-auto"
              >
                <X aria-hidden="true" />
                Choose another
              </Button>
            </div>
          </div>
        ) : (
          <div className="relative flex flex-col items-center text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl border border-border/80 bg-card text-primary shadow-soft">
              <UploadCloud aria-hidden="true" className="size-8" />
            </div>
            <h2 className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">
              Drop your scholarship PDF here
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              We read the document and turn it into a structured brief — eligibility, documents,
              deadlines, benefits — with a page reference behind every claim.
            </p>

            <Button
              size="lg"
              className="mt-6 w-full sm:w-auto"
              onClick={() => inputRef.current?.click()}
            >
              <UploadCloud aria-hidden="true" />
              Select a PDF
            </Button>

            <p className="mt-3 text-xs text-muted-foreground">
              or drag the file onto this panel
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-2xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <FileText aria-hidden="true" className="size-3.5" />
                PDF only
              </span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span>Up to {formatBytes(MAX_FILE_BYTES)}</span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span>Up to {MAX_PAGES} pages</span>
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            accept(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
      </div>

      {activeError ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive-soft p-4 text-left"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-destructive">{activeError.message}</p>
            {activeError.hint ? (
              <p className="mt-1 text-sm leading-relaxed text-destructive/90">{activeError.hint}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      <p className="mt-5 flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-muted-foreground">
        <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <span>
          Your PDF is processed in memory for this request and is never written to a database or
          disk. Only the extracted text is kept in this browser tab so you can ask follow-up
          questions.
        </span>
      </p>
    </div>
  );
}
