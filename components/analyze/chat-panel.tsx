"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  FileText,
  Loader2,
  MessageSquareText,
  RotateCcw,
  SearchX,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ChatMessage } from "@/lib/session";
import { MAX_QUESTION_CHARS, type PdfPage } from "@/lib/types";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "What is the exact deadline and how do I submit?",
  "Which documents do I still need to prepare?",
  "Am I eligible if I am in my second year?",
  "What does the scholarship actually cover?",
  "Summarize the most important conditions.",
];

interface ChatPanelProps {
  pages: PdfPage[];
  messages: ChatMessage[];
  pending: boolean;
  error: { message: string; hint?: string } | null;
  onSend: (question: string) => void;
  onRetry: () => void;
  className?: string;
}

export function ChatPanel({
  pages,
  messages,
  pending,
  error,
  onSend,
  onRetry,
  className,
}: ChatPanelProps) {
  const [draft, setDraft] = React.useState("");
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, pending, error]);

  const submit = (question: string) => {
    const trimmed = question.trim();
    if (trimmed.length < 2 || pending) return;
    onSend(trimmed.slice(0, MAX_QUESTION_CHARS));
    setDraft("");
    textareaRef.current?.focus();
  };

  const remaining = MAX_QUESTION_CHARS - draft.length;

  return (
    <section
      className={cn(
        "flex h-[calc(100dvh-17rem)] min-h-[420px] w-full min-w-0 flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-soft sm:h-[min(78vh,720px)] lg:h-[calc(100dvh-13rem)] lg:min-h-[560px]",
        className,
      )}
      aria-label="Ask the document"
    >
      <header className="flex items-center gap-3 border-b border-border/70 px-4 py-3.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
          <MessageSquareText aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold leading-tight">Ask this document</h2>
          <p className="truncate text-xs text-muted-foreground">
            Answers grounded in {pages.length} {pages.length === 1 ? "page" : "pages"} of your PDF
          </p>
        </div>
        <Badge variant="success" className="shrink-0">
          <ShieldCheck aria-hidden="true" className="size-3" />
          Grounded
        </Badge>
      </header>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
        aria-live="polite"
        aria-busy={pending}
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-center">
            <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles aria-hidden="true" className="size-4 text-accent" />
                Start with what matters
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                The assistant only uses text from this PDF. If the answer is not in the document,
                it will tell you instead of guessing.
              </p>
            </div>
            <ul className="mt-3 space-y-2">
              {SUGGESTIONS.map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    onClick={() => submit(suggestion)}
                    className="group flex w-full items-start gap-2 rounded-xl border border-border/80 bg-card px-3 py-2.5 text-left text-[0.8125rem] leading-snug transition-colors hover:border-primary/30 hover:bg-primary-soft/50"
                  >
                    <ArrowUp
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0 rotate-45 text-muted-foreground transition-colors group-hover:text-primary"
                    />
                    <span>{suggestion}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="space-y-4">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} onRetry={onRetry} />
            ))}
            {pending ? (
              <li className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="flex size-7 items-center justify-center rounded-lg bg-muted">
                  <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                </span>
                Reading the relevant pages…
              </li>
            ) : null}
          </ul>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="mx-4 mb-3 flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive-soft p-3"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-destructive">{error.message}</p>
            {error.hint ? (
              <p className="mt-0.5 text-xs leading-relaxed text-destructive/90">{error.hint}</p>
            ) : null}
            <button
              type="button"
              onClick={onRetry}
              className="mt-1.5 inline-flex items-center gap-1 text-2xs font-semibold uppercase tracking-[0.08em] text-destructive underline-offset-2 hover:underline"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              Try again
            </button>
          </div>
        </div>
      ) : null}

      <form
        className="border-t border-border/70 bg-card p-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit(draft);
        }}
      >
        <div className="rounded-2xl border border-input bg-background/60 p-2 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/20">
          <Textarea
            ref={textareaRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value.slice(0, MAX_QUESTION_CHARS))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit(draft);
              }
            }}
            rows={2}
            placeholder="Ask about eligibility, documents, deadlines…"
            className="max-h-32 min-h-[3.25rem] resize-none border-0 bg-transparent p-1.5 text-sm shadow-none focus-visible:ring-0"
            disabled={pending}
            aria-label="Your question"
          />
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="text-2xs text-muted-foreground">
              {remaining < 120 ? `${remaining} characters left` : "Enter to send · Shift + Enter for a new line"}
            </p>
            <Button
              type="submit"
              size="icon-sm"
              disabled={pending || draft.trim().length < 2}
              aria-label="Send question"
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <ArrowUp aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
        <p className="mt-2 text-center text-2xs leading-relaxed text-muted-foreground">
          Answers come from your PDF only. Verify critical details with the provider.
        </p>
      </form>
    </section>
  );
}

/** Minimal, safe inline formatting: **bold**, *italic*, `code`. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={index} className="font-semibold text-foreground">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          return (
            <code
              key={index}
              className="rounded bg-muted px-1 py-0.5 font-mono text-[0.8125rem]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </>
  );
}

function MessageBubble({ message, onRetry }: { message: ChatMessage; onRetry: () => void }) {
  const [openCitation, setOpenCitation] = React.useState<number | null>(null);
  const [copied, setCopied] = React.useState(false);

  if (message.role === "user") {
    return (
      <li className="flex justify-end">
        <div className="max-w-[88%] rounded-2xl rounded-br-md bg-secondary px-3.5 py-2.5 text-sm leading-relaxed text-secondary-foreground">
          {message.content}
        </div>
      </li>
    );
  }

  if (message.failed) {
    return (
      <li className="flex gap-2">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-destructive-soft text-destructive">
          <AlertCircle aria-hidden="true" className="size-3.5" />
        </span>
        <div className="min-w-0 rounded-2xl rounded-tl-md border border-destructive/25 bg-destructive-soft/60 px-3.5 py-2.5">
          <p className="text-sm leading-relaxed text-destructive">{message.content}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-1.5 inline-flex items-center gap-1 text-2xs font-semibold uppercase tracking-[0.08em] text-destructive hover:underline"
          >
            <RotateCcw aria-hidden="true" className="size-3" />
            Try again
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex gap-2">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Sparkles aria-hidden="true" className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-md border border-border/80 bg-background/70 px-3.5 py-2.5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            <RichText text={message.content} />
          </p>

          {message.citations && message.citations.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {message.citations.map((citation) => (
                <button
                  key={`${message.id}-p${citation.page}`}
                  type="button"
                  onClick={() =>
                    setOpenCitation((current) => (current === citation.page ? null : citation.page))
                  }
                  aria-expanded={openCitation === citation.page}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-2xs font-semibold transition-colors",
                    openCitation === citation.page
                      ? "border-primary/40 bg-primary-soft text-primary"
                      : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-primary",
                  )}
                >
                  <FileText aria-hidden="true" className="size-3" />
                  p. {citation.page}
                </button>
              ))}
            </div>
          ) : null}

          {openCitation !== null ? (
            <div className="mt-2 rounded-lg border-l-2 border-primary/30 bg-muted/60 px-2.5 py-2 text-xs italic leading-relaxed text-muted-foreground">
              {message.citations?.find((citation) => citation.page === openCitation)?.quote ??
                "Open the page in the brief to read the full passage."}
            </div>
          ) : null}

          {message.grounded === false && message.retrievalLimited === true ? (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-muted px-2 py-1.5 text-2xs leading-relaxed text-muted-foreground">
              <SearchX aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
              <span>
                Only {message.coverage?.searchedPages.length ?? "some"} of{" "}
                {message.coverage?.totalPages ?? "the"} pages could be searched, so this answer may
                be incomplete. Try asking about a specific section heading.
              </span>
            </p>
          ) : null}

          {message.grounded === false && message.retrievalLimited !== true ? (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-accent-soft/70 px-2 py-1.5 text-2xs leading-relaxed text-accent">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
              <span>
                The whole document was read and it does not specify this. Check the official source
                before assuming.
              </span>
            </p>
          ) : null}
        </div>

        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(message.content);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              } catch {
                setCopied(false);
              }
            }}
            className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-2xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {copied ? (
              <>
                <Check aria-hidden="true" className="size-3" /> Copied
              </>
            ) : (
              <>
                <Copy aria-hidden="true" className="size-3" /> Copy
              </>
            )}
          </button>
          {message.citations && message.citations.length > 0 ? (
            <span className="text-2xs text-muted-foreground">
              {message.citations.length} source {message.citations.length === 1 ? "page" : "pages"}
            </span>
          ) : null}
        </div>
      </div>
    </li>
  );
}
