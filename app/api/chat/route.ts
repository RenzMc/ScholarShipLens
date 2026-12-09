import { NextResponse } from "next/server";
import { ApiError, errorResponse } from "@/lib/errors";
import { generateJson } from "@/lib/gemini";
import { clampCitations, clampPages } from "@/lib/normalize";
import {
  CHAT_SWEEP_INSTRUCTION,
  CHAT_SYSTEM_INSTRUCTION,
  buildChatPrompt,
  chatResponseSchema,
} from "@/lib/prompts";
import {
  buildOutline,
  chunkPages,
  selectRelevantChunks,
  sweepDocument,
  type RetrievalResult,
} from "@/lib/retrieval";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { chatRequestSchema, type ChatResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

interface ModelAnswer {
  answer: string;
  citations: unknown;
  grounded: boolean;
  usedPages: unknown;
  model: string;
}

async function askModel(
  instruction: string,
  retrieval: RetrievalResult,
  params: {
    question: string;
    history?: { role: "user" | "assistant"; content: string }[];
    analysisSummary?: string;
    outline: { page: number; heading: string }[];
  },
): Promise<ModelAnswer> {
  const { data, model } = await generateJson<Record<string, unknown>>({
    systemInstruction: instruction,
    prompt: buildChatPrompt({
      question: params.question,
      excerpts: retrieval.chunks.map((chunk) => ({ page: chunk.page, text: chunk.text })),
      history: params.history,
      analysisSummary: params.analysisSummary,
      outline: params.outline,
      coverage: retrieval.coverage,
    }),
    schema: chatResponseSchema,
    temperature: 0.2,
    maxOutputTokens: 2048,
  });

  const answer =
    typeof data.answer === "string" && data.answer.trim().length > 0
      ? data.answer.trim().slice(0, 6_000)
      : "";

  return {
    answer,
    citations: data.citations,
    grounded: data.grounded === true,
    usedPages: data.usedPages,
    model,
  };
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const limit = rateLimit(`chat:${clientKey(request)}`, 20, 60_000);
    if (!limit.allowed) {
      throw new ApiError(
        "RATE_LIMITED",
        "You are asking questions faster than the free AI quota allows.",
        `Wait ${limit.retryAfterSeconds}s and send your question again.`,
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError("INVALID_REQUEST", "The request body must be JSON.");
    }

    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new ApiError(
        "INVALID_REQUEST",
        firstIssue?.message
          ? `Invalid request: ${firstIssue.message}`
          : "The chat request is missing required fields.",
        "Send { question, pages } where pages is the array returned by /api/analyze.",
      );
    }

    const { question, pages, history, analysisSummary } = parsed.data;

    const chunks = chunkPages(pages);
    if (chunks.length === 0) {
      throw new ApiError(
        "INVALID_REQUEST",
        "There is no document text to search.",
        "Re-run the analysis so the document text is available for chat.",
      );
    }

    const outline = buildOutline(pages);

    // Pass 1 — scored hybrid retrieval across the whole document.
    let retrieval = selectRelevantChunks(chunks, question);
    let result = await askModel(CHAT_SYSTEM_INSTRUCTION, retrieval, {
      question,
      history,
      analysisSummary,
      outline,
    });

    // Pass 2 — the scored pass found nothing. Before telling the student the
    // document is silent, re-read the entire document. This is the difference
    // between "not available" and "not retrieved".
    let usedSweep = false;
    if (!result.grounded && !retrieval.coverage.complete) {
      const sweep = sweepDocument(pages);
      if (sweep.chunks.length > retrieval.chunks.length) {
        const swept = await askModel(CHAT_SWEEP_INSTRUCTION, sweep, {
          question,
          history,
          analysisSummary,
          outline,
        });
        if (swept.grounded || swept.answer.length > 0) {
          retrieval = sweep;
          result = swept;
          usedSweep = true;
        }
      }
    }

    const allowedPages = new Set(retrieval.chunks.map((chunk) => chunk.page));

    const answer =
      result.answer.length > 0
        ? result.answer
        : "The document does not appear to answer that question. Try rephrasing it, or check the relevant section of the PDF directly.";

    const payload: ChatResponse = {
      answer,
      citations: clampCitations(result.citations, allowedPages),
      grounded: result.grounded,
      usedPages: clampPages(result.usedPages, allowedPages),
      retrievalLimited: !result.grounded && !retrieval.coverage.complete,
      coverage: {
        totalPages: retrieval.coverage.totalPages,
        searchedPages: retrieval.coverage.searchedPages,
        complete: retrieval.coverage.complete,
        mode: usedSweep ? "sweep" : retrieval.coverage.mode,
      },
      model: result.model,
    };

    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      endpoint: "/api/chat",
      method: "POST",
      contentType: "application/json",
      body: { question: "string", pages: "PdfPage[]", history: "optional" },
    },
    { status: 405 },
  );
}
