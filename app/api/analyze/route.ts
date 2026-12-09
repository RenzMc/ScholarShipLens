import { NextResponse } from "next/server";
import { ApiError, errorResponse } from "@/lib/errors";
import { generateJson, getModelId } from "@/lib/gemini";
import { normalizeAnalysis } from "@/lib/normalize";
import { extractPdfDocument } from "@/lib/pdf";
import {
  ANALYSIS_SYSTEM_INSTRUCTION,
  analysisResponseSchema,
  buildAnalysisPrompt,
} from "@/lib/prompts";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import {
  MAX_FILE_BYTES,
  analyzeResponseSchema,
  type AnalyzeResponse,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Vercel rejects bodies over 4.5 MB before the handler runs. */
const BODY_GUARD_BYTES = 4.6 * 1024 * 1024;

export async function POST(request: Request): Promise<NextResponse> {
  const startedAt = Date.now();

  try {
    const limit = rateLimit(`analyze:${clientKey(request)}`, 6, 60_000);
    if (!limit.allowed) {
      throw new ApiError(
        "RATE_LIMITED",
        "Too many analyses from this browser. Please wait a moment.",
        `Try again in ${limit.retryAfterSeconds}s.`,
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > BODY_GUARD_BYTES) {
      throw new ApiError(
        "FILE_TOO_LARGE",
        "This upload is larger than the 4 MB limit for a single request.",
        "Compress the PDF (most viewers offer 'Reduce file size'), or upload only the pages that contain the scholarship details.",
      );
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new ApiError(
        "INVALID_REQUEST",
        "The upload could not be read.",
        "Make sure you are sending a multipart form with a 'file' field containing a PDF.",
      );
    }

    const file = form.get("file");
    if (!file || typeof file === "string") {
      throw new ApiError("NO_FILE", "No PDF was attached to the request.");
    }

    const isPdfType =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdfType) {
      throw new ApiError(
        "UNSUPPORTED_TYPE",
        "Only PDF files are supported.",
        "Export your scholarship document as a PDF and upload it again.",
      );
    }

    if (file.size === 0) {
      throw new ApiError("PDF_CORRUPTED", "The uploaded file is empty.");
    }

    if (file.size > MAX_FILE_BYTES) {
      throw new ApiError(
        "FILE_TOO_LARGE",
        `This PDF is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The limit is 4 MB.`,
        "Compress the PDF or upload only the pages with the scholarship details.",
      );
    }

    const buffer = await file.arrayBuffer();
    const header = new TextDecoder("latin1").decode(new Uint8Array(buffer, 0, 5));
    if (header !== "%PDF-") {
      throw new ApiError(
        "PDF_CORRUPTED",
        "This file is not a valid PDF.",
        "The extension says PDF but the contents are different. Re-export the original document.",
      );
    }

    const extracted = await extractPdfDocument(buffer);

    const { data, model } = await generateJson<unknown>({
      systemInstruction: ANALYSIS_SYSTEM_INSTRUCTION,
      prompt: buildAnalysisPrompt(extracted.pages),
      schema: analysisResponseSchema,
      temperature: 0.1,
      maxOutputTokens: 4096,
    });

    const analysis = normalizeAnalysis(data, extracted.pageCount);

    const payload: AnalyzeResponse = analyzeResponseSchema.parse({
      document: {
        fileName: file.name.slice(0, 200),
        fileSize: file.size,
        pageCount: extracted.pageCount,
        analyzedPages: extracted.pages.length,
        charCount: extracted.charCount,
        truncated: extracted.truncated,
        pages: extracted.pages,
      },
      analysis,
      meta: {
        model,
        durationMs: Date.now() - startedAt,
      },
    });

    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      console.warn(`[analyze] ${error.code}`);
    } else if (error instanceof Error && error.name === "ZodError") {
      console.error("[analyze] response failed validation");
      return errorResponse(
        new ApiError(
          "UPSTREAM_ERROR",
          "The analysis came back in an unexpected shape.",
          "Please retry — the model occasionally returns malformed JSON.",
        ),
      );
    }
    return errorResponse(error);
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      endpoint: "/api/analyze",
      method: "POST",
      contentType: "multipart/form-data",
      field: "file",
      maxFileBytes: MAX_FILE_BYTES,
      model: getModelId(),
    },
    { status: 405 },
  );
}
