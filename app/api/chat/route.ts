import { NextResponse } from "next/server";
import { ApiError, errorResponse } from "@/lib/errors";
import { generateJson } from "@/lib/gemini";
import { clampCitations, clampPages } from "@/lib/normalize";
import {
  CHAT_SYSTEM_INSTRUCTION,
  buildChatPrompt,
  chatResponseSchema,
} from "@/lib/prompts";
import { chunkPages, selectRelevantChunks } from "@/lib/retrieval";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { chatRequestSchema, type ChatResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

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

    const excerpts = selectRelevantChunks(chunks, question);
    const allowedPages = new Set(excerpts.map((excerpt) => excerpt.page));

    const { data, model } = await generateJson<Record<string, unknown>>({
      systemInstruction: CHAT_SYSTEM_INSTRUCTION,
      prompt: buildChatPrompt({
        question,
        excerpts,
        history,
        analysisSummary,
      }),
      schema: chatResponseSchema,
      temperature: 0.2,
      maxOutputTokens: 2048,
    });

    const answer =
      typeof data.answer === "string" && data.answer.trim().length > 0
        ? data.answer.trim().slice(0, 6_000)
        : "The document does not appear to answer that question. Try rephrasing it, or check the relevant section of the PDF directly.";

    const payload: ChatResponse = {
      answer,
      citations: clampCitations(data.citations, allowedPages),
      grounded: data.grounded === true,
      usedPages: clampPages(data.usedPages, allowedPages),
      model,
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
