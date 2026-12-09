import { GoogleGenAI, type Schema } from "@google/genai";
import { ApiError, mapUpstreamError } from "@/lib/errors";

/**
 * Free-tier friendly defaults. Gemini 3.5 Flash is fast, cheap, and available
 * on the free tier; the lite model is used as a fallback when capacity spikes.
 */
const DEFAULT_MODEL = "gemini-3.5-flash";
const FALLBACK_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
];

const REQUEST_TIMEOUT_MS = 55_000;

let cachedClient: { key: string; client: GoogleGenAI } | null = null;

export function getModelId(): string {
  return (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
}

function getApiKey(): string {
  // GEMINI_API_KEY is the documented name; GEMINI_API is accepted as an alias.
  const key = (process.env.GEMINI_API_KEY || process.env.GEMINI_API || "").trim();
  if (!key) {
    throw new ApiError(
      "MISSING_API_KEY",
      "The Gemini API key is not configured on the server.",
      "Add GEMINI_API_KEY in Vercel → Project → Settings → Environment Variables, then redeploy.",
    );
  }
  return key;
}

function getClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedClient || cachedClient.key !== apiKey) {
    cachedClient = {
      key: apiKey,
      client: new GoogleGenAI({
        apiKey,
        // The stable Flash aliases live on v1beta; the SDK defaults to v1.
        httpOptions: { timeout: REQUEST_TIMEOUT_MS, apiVersion: "v1beta" },
      }),
    };
  }
  return cachedClient.client;
}

export interface JsonRequest {
  systemInstruction: string;
  prompt: string;
  schema: Schema;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface JsonResult<T> {
  data: T;
  model: string;
  raw: string;
}

/**
 * Calls Gemini with a strict JSON response schema and validates nothing here —
 * callers validate with zod so a malformed model reply becomes a clean error.
 */
export async function generateJson<T>(request: JsonRequest): Promise<JsonResult<T>> {
  const client = getClient();
  const candidates = Array.from(new Set([getModelId(), ...FALLBACK_MODELS]));
  let lastError: unknown = null;

  for (const model of candidates) {
    try {
      // Gemini 3.x Flash models accept a zero thinking budget, which keeps
      // extraction fast and cheap. The lite models reject the field entirely.
      const supportsThinkingBudget = !/lite/i.test(model);

      const response = await client.models.generateContent({
        model,
        contents: request.prompt,
        config: {
          systemInstruction: request.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: request.schema,
          temperature: request.temperature ?? 0.15,
          maxOutputTokens: request.maxOutputTokens ?? 8192,
          ...(supportsThinkingBudget ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      });

      const raw = response.text?.trim() ?? "";
      if (!raw) {
        lastError = new Error("Empty response from model");
        continue;
      }

      return { data: parseJson<T>(raw), model, raw };
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);

      // Retired model ids, capacity spikes, and per-model quota limits should
      // fall through to the next candidate instead of failing the request.
      if (
        /\b404\b|\b429\b|\b500\b|\b502\b|\b503\b|NOT_FOUND|UNAVAILABLE|not found|not supported|high demand|overloaded/i.test(
          message,
        )
      ) {
        continue;
      }

      throw mapUpstreamError(error);
    }
  }

  throw mapUpstreamError(lastError);
}

function parseJson<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        /* fall through */
      }
    }
    throw new ApiError(
      "UPSTREAM_ERROR",
      "The AI returned a response that could not be read.",
      "Please try again — this is usually a one-off model glitch.",
    );
  }
}
