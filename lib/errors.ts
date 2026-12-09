import { NextResponse } from "next/server";
import type { ApiErrorBody, ApiErrorCode } from "@/lib/types";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  INVALID_REQUEST: 400,
  NO_FILE: 400,
  FILE_TOO_LARGE: 413,
  UNSUPPORTED_TYPE: 415,
  PDF_ENCRYPTED: 422,
  PDF_CORRUPTED: 422,
  PDF_NO_TEXT: 422,
  PDF_TOO_MANY_PAGES: 422,
  MISSING_API_KEY: 503,
  MODEL_UNAVAILABLE: 503,
  RATE_LIMITED: 429,
  UPSTREAM_ERROR: 502,
  TIMEOUT: 504,
  INTERNAL_ERROR: 500,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly hint?: string;

  constructor(code: ApiErrorCode, message: string, hint?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = STATUS_BY_CODE[code] ?? 500;
    this.hint = hint;
  }
}

export function errorResponse(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, hint: error.hint } },
      { status: error.status },
    );
  }

  // Never surface internal details (or document content) to the client.
  console.error("[api] unhandled error:", error instanceof Error ? error.name : "unknown");
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong while processing your request.",
        hint: "Please try again. If it keeps failing, try a smaller PDF.",
      },
    },
    { status: 500 },
  );
}

/** Maps a Gemini SDK/HTTP failure onto a user-actionable API error. */
export function mapUpstreamError(error: unknown): ApiError {
  const raw = error instanceof Error ? error.message : String(error);
  const status = extractStatus(raw);

  if (status === 429) {
    return new ApiError(
      "RATE_LIMITED",
      "The AI service is rate limiting requests right now.",
      "Gemini free-tier quotas reset per minute. Wait about 30 seconds and try again.",
    );
  }

  if (status === 404) {
    return new ApiError(
      "MODEL_UNAVAILABLE",
      "The configured Gemini model is not available for this API key.",
      "Set GEMINI_MODEL to gemini-flash-latest (or gemini-2.5-flash) in your environment variables.",
    );
  }

  if (status === 400 && /api key|api_key|unauthenticated|permission/i.test(raw)) {
    return new ApiError(
      "MISSING_API_KEY",
      "The Gemini API key was rejected.",
      "Check that GEMINI_API_KEY is set correctly in Vercel environment variables, then redeploy.",
    );
  }

  if (status === 401 || status === 403) {
    return new ApiError(
      "MISSING_API_KEY",
      "The Gemini API key is missing or invalid.",
      "Set a valid GEMINI_API_KEY in Vercel → Settings → Environment Variables.",
    );
  }

  if (status === 503 || status === 500 || status === 502) {
    return new ApiError(
      "UPSTREAM_ERROR",
      "The AI service is temporarily unavailable.",
      "This is usually brief. Please retry in a few seconds.",
    );
  }

  if (/timeout|timed out|ETIMEDOUT|aborted/i.test(raw)) {
    return new ApiError(
      "TIMEOUT",
      "The AI request took too long and was cancelled.",
      "Try a shorter PDF or ask a more specific question.",
    );
  }

  return new ApiError(
    "UPSTREAM_ERROR",
    "The AI service returned an unexpected response.",
    "Please try again in a moment.",
  );
}

function extractStatus(message: string): number | undefined {
  const jsonMatch = message.match(/"code"\s*:\s*(\d{3})/);
  if (jsonMatch) return Number(jsonMatch[1]);
  const statusMatch = message.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  if (statusMatch) return Number(statusMatch[1]);
  return undefined;
}
