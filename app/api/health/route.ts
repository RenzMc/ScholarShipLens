import { NextResponse } from "next/server";
import { getModelId } from "@/lib/gemini";
import { MAX_CHARS, MAX_FILE_BYTES, MAX_PAGES } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const hasApiKey = Boolean(
    (process.env.GEMINI_API_KEY || process.env.GEMINI_API || "").trim(),
  );

  return NextResponse.json(
    {
      status: hasApiKey ? "ok" : "degraded",
      service: "scholarship-lens",
      runtime: "vercel-nodejs",
      timestamp: new Date().toISOString(),
      gemini: {
        configured: hasApiKey,
        model: getModelId(),
      },
      limits: {
        maxFileBytes: MAX_FILE_BYTES,
        maxPages: MAX_PAGES,
        maxChars: MAX_CHARS,
        requestBodyBytes: 4_500_000,
        maxDurationSeconds: 60,
      },
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
