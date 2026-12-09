"use client";

import * as React from "react";
import { FileText, MessageSquareText, Plus, ShieldCheck, Sparkles } from "lucide-react";
import { AnalysisBrief } from "@/components/analyze/analysis-brief";
import { ChatPanel } from "@/components/analyze/chat-panel";
import { Dropzone, type UploadError } from "@/components/analyze/dropzone";
import { ProcessingPanel } from "@/components/analyze/processing-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { askQuestion, analyzePdf, ClientApiError } from "@/lib/api-client";
import { summarizeAnalysis } from "@/lib/normalize";
import {
  clearSession,
  loadSession,
  newMessageId,
  saveSession,
  type ChatMessage,
} from "@/lib/session";
import type { AnalyzeResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

type Stage = "idle" | "working" | "ready";
type MobileTab = "brief" | "chat";

export function AnalyzeWorkspace() {
  const [hydrated, setHydrated] = React.useState(false);
  const [stage, setStage] = React.useState<Stage>("idle");
  const [file, setFile] = React.useState<File | null>(null);
  const [data, setData] = React.useState<AnalyzeResponse | null>(null);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [uploadError, setUploadError] = React.useState<UploadError | null>(null);
  const [chatError, setChatError] = React.useState<{ message: string; hint?: string } | null>(null);
  const [pending, setPending] = React.useState(false);
  const [mobileTab, setMobileTab] = React.useState<MobileTab>("brief");

  const messagesRef = React.useRef<ChatMessage[]>([]);
  const abortRef = React.useRef<AbortController | null>(null);
  const lastQuestionRef = React.useRef<string | null>(null);
  const workspaceRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  React.useEffect(() => {
    const saved = loadSession();
    if (saved) {
      setData(saved.data);
      setMessages(saved.messages);
      messagesRef.current = saved.messages;
      setStage("ready");
    }
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const handleAnalyze = async () => {
    if (!file || stage === "working") return;

    setUploadError(null);
    setChatError(null);
    setStage("working");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await analyzePdf(file, controller.signal);
      setData(result);
      setMessages([]);
      messagesRef.current = [];
      setStage("ready");
      saveSession(result, []);
      window.setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      const apiError = error instanceof ClientApiError ? error : null;
      setUploadError({
        message:
          apiError?.message ??
          "We could not analyze this document. Please try again in a moment.",
        hint: apiError?.hint,
        code: apiError?.code,
      });
      setStage("idle");
    } finally {
      abortRef.current = null;
    }
  };

  const send = async (question: string, mode: "new" | "retry" = "new") => {
    if (!data || pending) return;

    let base = messagesRef.current;
    if (mode === "retry") {
      base = base.filter((message) => !message.failed);
      const last = base[base.length - 1];
      if (last?.role === "user" && last.content === question) base = base.slice(0, -1);
    }

    const userMessage: ChatMessage = {
      id: newMessageId(),
      role: "user",
      content: question,
    };
    const nextMessages = [...base, userMessage];

    lastQuestionRef.current = question;
    setMessages(nextMessages);
    messagesRef.current = nextMessages;
    setPending(true);
    setChatError(null);

    const history = base
      .filter((message) => !message.failed)
      .slice(-12)
      .map((message) => ({ role: message.role, content: message.content.slice(0, 4_000) }));

    try {
      const response = await askQuestion({
        question,
        pages: data.document.pages,
        history,
        analysisSummary: summarizeAnalysis(data.analysis),
      });

      const assistantMessage: ChatMessage = {
        id: newMessageId(),
        role: "assistant",
        content: response.answer,
        citations: response.citations.map((citation) => ({
          page: citation.page,
          quote: citation.quote ?? null,
        })),
        grounded: response.grounded,
        retrievalLimited: response.retrievalLimited,
        coverage: response.coverage,
      };

      const withAnswer = [...nextMessages, assistantMessage];
      setMessages(withAnswer);
      messagesRef.current = withAnswer;
      saveSession(data, withAnswer);
    } catch (error) {
      const apiError = error instanceof ClientApiError ? error : null;
      const message =
        apiError?.message ??
        "The assistant could not answer that question. Please try again.";

      setChatError({ message, hint: apiError?.hint });
      const failedMessage: ChatMessage = {
        id: newMessageId(),
        role: "assistant",
        content: message,
        failed: true,
      };
      const withFailure = [...nextMessages, failedMessage];
      setMessages(withFailure);
      messagesRef.current = withFailure;
    } finally {
      setPending(false);
    }
  };

  const handleNewDocument = () => {
    abortRef.current?.abort();
    clearSession();
    setData(null);
    setMessages([]);
    messagesRef.current = [];
    setFile(null);
    setStage("idle");
    setUploadError(null);
    setChatError(null);
    setPending(false);
    setMobileTab("brief");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const askFromBrief = (question: string) => {
    setMobileTab("chat");
    void send(question);
  };

  const hasChat = messages.length > 0;
  // On phones the chat gets the full screen once opened, like a messaging app.
  const chatOnly = stage === "ready" && mobileTab === "chat";

  return (
    <main id="main-content" className="pb-16">
      {/* Workspace masthead ------------------------------------------------ */}
      <div
        className={cn(
          "relative overflow-hidden border-b border-border/70",
          chatOnly && "hidden lg:block",
        )}
      >
        <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-60" />
        <div aria-hidden="true" className="absolute inset-0 bg-lens-glow opacity-70" />
        <div className="container relative py-6 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <span className="inline-flex size-1.5 rounded-full bg-success" aria-hidden="true" />
                Analysis workspace
              </p>
              <h1 className="mt-2 font-display text-2xl leading-tight tracking-tight sm:text-4xl">
                {stage === "ready" && data
                  ? "Your scholarship, decoded."
                  : "Turn a scholarship PDF into a clear plan."}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {stage === "ready" && data
                  ? "Read the brief, open any page reference to see the original wording, then ask follow-up questions."
                  : "Upload the announcement or guideline PDF. We extract the facts, cite the page behind each one, and never fill in what the document leaves out."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="bg-card/70">
                <ShieldCheck aria-hidden="true" className="size-3 text-success" />
                Processed in memory
              </Badge>
              {stage === "ready" && data ? (
                <Button variant="outline" size="sm" onClick={handleNewDocument}>
                  <Plus aria-hidden="true" />
                  New document
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div ref={workspaceRef} className="container pt-6 sm:pt-8">
        {!hydrated ? (
          <WorkspaceSkeleton />
        ) : stage === "working" && file ? (
          <ProcessingPanel fileName={file.name} fileSize={file.size} />
        ) : stage === "ready" && data ? (
          <>
            {/* Mobile switch */}
            <div className="sticky top-16 z-30 -mx-4 mb-4 border-b border-border/70 bg-background/90 px-4 py-2 backdrop-blur-xl lg:hidden">
              <div
                role="tablist"
                aria-label="Workspace view"
                className="flex gap-1 rounded-xl border border-border/70 bg-muted/60 p-1"
              >
                <button
                  role="tab"
                  aria-selected={mobileTab === "brief"}
                  onClick={() => setMobileTab("brief")}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.8125rem] font-medium transition-colors",
                    mobileTab === "brief"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground",
                  )}
                >
                  <FileText aria-hidden="true" className="size-3.5" />
                  Brief
                </button>
                <button
                  role="tab"
                  aria-selected={mobileTab === "chat"}
                  onClick={() => setMobileTab("chat")}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.8125rem] font-medium transition-colors",
                    mobileTab === "chat"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground",
                  )}
                >
                  <MessageSquareText aria-hidden="true" className="size-3.5" />
                  Ask
                  {hasChat ? (
                    <span className="rounded-full bg-primary-soft px-1.5 text-2xs font-semibold text-primary">
                      {messages.filter((message) => message.role === "user").length}
                    </span>
                  ) : null}
                </button>
              </div>
            </div>

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] xl:gap-6">
              <div className={cn("min-w-0", mobileTab !== "brief" && "hidden lg:block")}>
                <AnalysisBrief data={data} onAsk={askFromBrief} />
              </div>

              <div className={cn("min-w-0", mobileTab !== "chat" && "hidden lg:block")}>
                <div className="lg:sticky lg:top-20">
                  <ChatPanel
                    className={chatOnly ? "h-[calc(100dvh-9.5rem)]" : undefined}
                    pages={data.document.pages}
                    messages={messages}
                    pending={pending}
                    error={chatError}
                    onSend={(question) => void send(question)}
                    onRetry={() => {
                      if (lastQuestionRef.current) void send(lastQuestionRef.current, "retry");
                    }}
                  />
                  {!hasChat ? (
                    <p className="mt-3 hidden items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground lg:flex">
                      <Sparkles aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent" />
                      Try asking about eligibility or documents. Every answer names the pages it
                      used.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="mx-auto max-w-3xl">
            <Dropzone
              file={file}
              onFileSelected={setFile}
              onAnalyze={() => void handleAnalyze()}
              onClearError={() => setUploadError(null)}
              error={uploadError}
              busy={stage === "working"}
            />

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                {
                  title: "Seven structured sections",
                  body: "Eligibility, academics, documents, benefits, steps, dates, and fine print.",
                },
                {
                  title: "A page behind every claim",
                  body: "Open the source page and read the exact sentence we relied on.",
                },
                {
                  title: "Honest about gaps",
                  body: "Missing details are labelled, never invented or smoothed over.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-border/70 bg-card/70 p-4"
                >
                  <p className="text-sm font-semibold tracking-tight">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function WorkspaceSkeleton() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse">
      <div className="h-72 rounded-3xl border border-border/70 bg-card/70" />
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-24 rounded-2xl border border-border/70 bg-card/60" />
        ))}
      </div>
    </div>
  );
}
