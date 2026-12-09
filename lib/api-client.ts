import type {
  AnalyzeResponse,
  ApiErrorBody,
  ApiErrorCode,
  ChatRequest,
  ChatResponse,
} from "@/lib/types";

export class ClientApiError extends Error {
  readonly code: ApiErrorCode | "NETWORK_ERROR";
  readonly status: number;
  readonly hint?: string;

  constructor(
    message: string,
    options: { code: ApiErrorCode | "NETWORK_ERROR"; status?: number; hint?: string },
  ) {
    super(message);
    this.name = "ClientApiError";
    this.code = options.code;
    this.status = options.status ?? 0;
    this.hint = options.hint;
  }
}

const FALLBACK_MESSAGE = "Something went wrong while processing your request.";

async function toClientError(response: Response): Promise<ClientApiError> {
  let body: ApiErrorBody | null = null;
  try {
    body = (await response.json()) as ApiErrorBody;
  } catch {
    body = null;
  }

  const error = body?.error;
  return new ClientApiError(error?.message || FALLBACK_MESSAGE, {
    code: error?.code ?? "INTERNAL_ERROR",
    status: response.status,
    hint: error?.hint,
  });
}

function networkError(): ClientApiError {
  return new ClientApiError(
    "We could not reach the analysis service. Check your connection and try again.",
    { code: "NETWORK_ERROR" },
  );
}

export async function analyzePdf(file: File, signal?: AbortSignal): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);

  let response: Response;
  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      body: formData,
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw networkError();
  }

  if (!response.ok) throw await toClientError(response);

  try {
    return (await response.json()) as AnalyzeResponse;
  } catch {
    throw new ClientApiError("The analysis service returned an unreadable response.", {
      code: "INTERNAL_ERROR",
      status: response.status,
    });
  }
}

export async function askQuestion(
  payload: ChatRequest,
  signal?: AbortSignal,
): Promise<ChatResponse> {
  let response: Response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      body: JSON.stringify(payload),
      signal,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw networkError();
  }

  if (!response.ok) throw await toClientError(response);

  try {
    return (await response.json()) as ChatResponse;
  } catch {
    throw new ClientApiError("The assistant returned an unreadable response.", {
      code: "INTERNAL_ERROR",
      status: response.status,
    });
  }
}
